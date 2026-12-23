//! Reads Bible packs and searches them. Compiled to WebAssembly for the app.
//!
//! Pack layout (little endian):
//!   "JBP1", then 66 x [offset u32, packed length u32], then one raw-DEFLATE
//!   block per book. A decoded block is UTF-8 text: verses separated by '\n',
//!   chapters by '\x0c'. Verse and chapter numbers are implied by position.

use std::cell::RefCell;

pub const MAGIC: &[u8; 4] = b"JBP1";
pub const BOOKS: usize = 66;
pub const HEADER: usize = 4 + BOOKS * 8;
/// Longest book is about 260 KB; refuse anything absurd from a bad download.
const MAX_BOOK: usize = 4 << 20;

pub fn inflate(block: &[u8]) -> Option<String> {
    let raw = miniz_oxide::inflate::decompress_to_vec_with_limit(block, MAX_BOOK).ok()?;
    String::from_utf8(raw).ok()
}

/// Lower-case, strip accents, and turn punctuation runs into single spaces.
pub fn fold_into(text: &str, out: &mut String) {
    let start = out.len();
    for c in text.chars() {
        let folded = match c {
            'a'..='z' | '0'..='9' => c,
            'A'..='Z' => c.to_ascii_lowercase(),
            'À'..='Å' | 'à'..='å' => 'a',
            'Ç' | 'ç' => 'c',
            'È'..='Ë' | 'è'..='ë' => 'e',
            'Ì'..='Ï' | 'ì'..='ï' => 'i',
            'Ñ' | 'ñ' => 'n',
            'Ò'..='Ö' | 'ò'..='ö' => 'o',
            'Ù'..='Ü' | 'ù'..='ü' => 'u',
            'Ý' | 'ý' | 'ÿ' => 'y',
            '\u{300}'..='\u{36f}' => continue,
            _ if c.is_alphanumeric() => {
                out.extend(c.to_lowercase());
                continue;
            }
            _ => ' ',
        };
        if folded != ' ' || (out.len() > start && !out.ends_with(' ')) {
            out.push(folded);
        }
    }
    if out.len() > start && out.ends_with(' ') {
        out.pop();
    }
}

struct Verse {
    book: u8,
    chapter: u8,
    verse: u8,
    text: u32,
    folded: u32,
}

pub struct Bible {
    text: String,
    folded: String,
    verses: Vec<Verse>,
}

impl Bible {
    pub fn open(pack: &[u8]) -> Option<Bible> {
        if pack.len() < HEADER || &pack[..4] != MAGIC {
            return None;
        }
        let word = |at: usize| u32::from_le_bytes(pack[at..at + 4].try_into().unwrap()) as usize;
        let mut bible = Bible {
            text: String::with_capacity(4_400_000),
            folded: String::with_capacity(4_200_000),
            verses: Vec::with_capacity(31_200),
        };
        for book in 0..BOOKS {
            let (start, len) = (word(4 + book * 8), word(8 + book * 8));
            let block = inflate(pack.get(start..start.checked_add(len)?)?)?;
            for (c, chapter) in block.split('\x0c').enumerate() {
                for (v, verse) in chapter.split('\n').enumerate() {
                    bible.verses.push(Verse {
                        book: book as u8,
                        chapter: (c + 1) as u8,
                        verse: (v + 1) as u8,
                        text: bible.text.len() as u32,
                        folded: bible.folded.len() as u32,
                    });
                    bible.text.push_str(verse);
                    fold_into(verse, &mut bible.folded);
                    bible.folded.push('\n');
                }
            }
        }
        Some(bible)
    }

    /// First line is the total number of matches; then up to `max` lines of
    /// `book \t chapter \t verse \t text`. Every query word must occur, as a
    /// substring, so "thixo" finds "uThixo" and "kaThixo".
    pub fn search(&self, query: &str, max: usize) -> String {
        let mut q = String::new();
        fold_into(query, &mut q);
        let mut terms: Vec<&str> = q.split(' ').filter(|t| t.chars().count() >= 2).collect();
        // Scan for the longest (rarest) word, then check the others in place.
        terms.sort_by_key(|t| std::cmp::Reverse(t.len()));
        let Some((rarest, rest)) = terms.split_first() else {
            return "0".into();
        };

        let (mut total, mut rows, mut from) = (0usize, String::new(), 0usize);
        while let Some(hit) = self.folded[from..].find(rarest) {
            let at = (from + hit) as u32;
            let i = self.verses.partition_point(|v| v.folded <= at) - 1;
            let end = self.verses.get(i + 1).map_or(self.folded.len(), |v| v.folded as usize);
            let verse = &self.folded[self.verses[i].folded as usize..end];
            if rest.iter().all(|t| verse.contains(t)) {
                if total < max {
                    let v = &self.verses[i];
                    let stop = self.verses.get(i + 1).map_or(self.text.len(), |n| n.text as usize);
                    rows.push_str(&format!(
                        "\n{}\t{}\t{}\t{}",
                        v.book, v.chapter, v.verse, &self.text[v.text as usize..stop]
                    ));
                }
                total += 1;
            }
            from = end;
        }
        format!("{total}{rows}")
    }
}

/* ── WebAssembly interface ──────────────────────────────────────────────
   Strings and bytes cross as [length u32][data]. JS calls `alloc`, writes
   the data after the length, and passes the pointer in; every function
   takes ownership of its argument. Results use the same shape, and JS
   gives them back with `release`. A null result means bad data. */

thread_local!(static OPEN: RefCell<Option<Bible>> = const { RefCell::new(None) });

fn give(data: &[u8]) -> *mut u8 {
    let mut buf = Vec::with_capacity(4 + data.len());
    buf.extend_from_slice(&(data.len() as u32).to_le_bytes());
    buf.extend_from_slice(data);
    Box::into_raw(buf.into_boxed_slice()) as *mut u8
}

/// # Safety
/// `ptr` must come from `alloc` or a result, and must not be used again.
unsafe fn take(ptr: *mut u8) -> Box<[u8]> {
    let len = u32::from_le_bytes(*(ptr as *const [u8; 4])) as usize;
    Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, 4 + len))
}

#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    give(&vec![0; len])
}

/// # Safety
/// See `take`.
#[no_mangle]
pub unsafe extern "C" fn release(ptr: *mut u8) {
    drop(take(ptr));
}

/// Decode one book's block to text.
/// # Safety
/// See `take`.
#[no_mangle]
pub unsafe extern "C" fn read_book(block: *mut u8) -> *mut u8 {
    inflate(&take(block)[4..]).map_or(std::ptr::null_mut(), |text| give(text.as_bytes()))
}

/// Load a whole pack for searching, replacing any open one. Returns 1 if valid.
/// # Safety
/// See `take`.
#[no_mangle]
pub unsafe extern "C" fn open(pack: *mut u8) -> u32 {
    let pack = take(pack);
    OPEN.with(|o| {
        o.replace(None); // free the old Bible before building the new one
        let bible = Bible::open(&pack[4..]);
        let ok = bible.is_some();
        o.replace(bible);
        ok as u32
    })
}

/// # Safety
/// See `take`.
#[no_mangle]
pub unsafe extern "C" fn search(query: *mut u8, max: usize) -> *mut u8 {
    let query = take(query);
    let query = String::from_utf8_lossy(&query[4..]);
    OPEN.with(|o| match &*o.borrow() {
        Some(bible) => give(bible.search(&query, max).as_bytes()),
        None => std::ptr::null_mut(),
    })
}
