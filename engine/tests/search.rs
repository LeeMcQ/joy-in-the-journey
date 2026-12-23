use bible_engine::{fold_into, Bible, BOOKS, HEADER, MAGIC};

fn fold(s: &str) -> String {
    let mut out = String::new();
    fold_into(s, &mut out);
    out
}

/// A pack whose first book is `text` and whose other books are one short verse.
fn bible(text: &str) -> Bible {
    let (mut head, mut body) = (MAGIC.to_vec(), vec![]);
    for i in 0..BOOKS {
        let raw = if i == 0 { text } else { "x" };
        let block = miniz_oxide::deflate::compress_to_vec(raw.as_bytes(), 6);
        head.extend(((HEADER + body.len()) as u32).to_le_bytes());
        head.extend((block.len() as u32).to_le_bytes());
        body.extend(block);
    }
    head.extend(body);
    Bible::open(&head).unwrap()
}

#[test]
fn folds_accents_and_punctuation() {
    assert_eq!(fold("“Wêreld” — só, God's  Seun!"), "wereld so god s seun");
    assert_eq!(fold("..."), "");
}

#[test]
fn every_word_must_match_inside_one_verse() {
    let b = bible("UThixo wadala izulu\nnomhlaba\x0cIzulu likaThixo, izulu");
    assert_eq!(b.search("thixo", 9), "2\n0\t1\t1\tUThixo wadala izulu\n0\t2\t1\tIzulu likaThixo, izulu");
    assert_eq!(b.search("IZULU wadala", 9), "1\n0\t1\t1\tUThixo wadala izulu");
    assert_eq!(b.search("wadala nomhlaba", 9), "0");
}

#[test]
fn counts_all_but_returns_at_most_max() {
    assert_eq!(bible("aa bb\naa\naa").search("aa", 1), "3\n0\t1\t1\taa bb");
    assert_eq!(bible("aa").search("a !", 9), "0");
}

#[test]
fn rejects_damaged_packs() {
    assert!(Bible::open(b"<!doctype html>").is_none());
    let mut bad = MAGIC.to_vec();
    bad.resize(HEADER, 0xff);
    assert!(Bible::open(&bad).is_none());
}
