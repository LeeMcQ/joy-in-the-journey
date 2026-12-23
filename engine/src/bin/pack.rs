//! Builds public/bibles/<id>-<version>.bin from engine/bibles/<id>.json, then
//! reads each pack back and checks every verse against its source.
//! Usage: cargo run --release --features pack -- <json dir> <out dir> <version>

use bible_engine::{inflate, BOOKS, HEADER, MAGIC};
use serde_json::Value;
use std::{fs, path::Path};

/// Strip source markup: [italics], ‹words of Christ›, ¶ and doubled spaces.
fn clean(text: &str) -> String {
    let bare: String = text.chars().filter(|c| !"[]‹›¶".contains(*c)).collect();
    bare.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// (book name, chapter, verse, text) in source order, from either JSON shape.
fn verses(json: &Value) -> Vec<(String, usize, usize, String)> {
    let num = |v: &Value| v.as_u64().expect("number") as usize;
    let text = |v: &Value| clean(v["text"].as_str().expect("text"));
    if let Some(flat) = json["verses"].as_array() {
        return flat
            .iter()
            .map(|v| (v["book_name"].as_str().unwrap().into(), num(&v["chapter"]), num(&v["verse"]), text(v)))
            .collect();
    }
    let mut out = vec![];
    for b in json["books"].as_array().expect("books") {
        for c in b["chapters"].as_array().unwrap() {
            for v in c["verses"].as_array().unwrap() {
                out.push((b["name"].as_str().unwrap().into(), num(&c["chapter"]), num(&v["verse"]), text(v)));
            }
        }
    }
    out
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let [src, out, version] = args.as_slice() else { panic!("usage: pack <json dir> <out dir> <version>") };
    let mut canon: Option<Vec<String>> = None;

    for id in ["afr", "kjv", "web", "xho"] {
        let json = fs::read_to_string(Path::new(src).join(format!("{id}.json"))).expect("source JSON");
        let all = verses(&serde_json::from_str(&json).expect("valid JSON"));

        let (mut names, mut blocks): (Vec<String>, Vec<String>) = (vec![], vec![]);
        let mut at = (0, 0);
        for (book, chapter, verse, text) in &all {
            if names.last() != Some(book) {
                names.push(book.clone());
                blocks.push(String::new());
                at = (1, 0);
            } else if *chapter == at.0 + 1 {
                blocks.last_mut().unwrap().push('\x0c');
                at = (at.0 + 1, 0);
            } else {
                blocks.last_mut().unwrap().push('\n');
            }
            at.1 += 1;
            assert_eq!((*chapter, *verse), at, "{id}: gap in numbering at {book} {chapter}:{verse}");
            blocks.last_mut().unwrap().push_str(text);
        }
        assert_eq!(names.len(), BOOKS, "{id}: expected 66 books");
        assert_eq!(canon.get_or_insert_with(|| names.clone()), &names, "{id}: book order differs");

        let (mut head, mut body) = (MAGIC.to_vec(), vec![]);
        for block in &blocks {
            let mut packed = vec![];
            zopfli::compress(Default::default(), zopfli::Format::Deflate, block.as_bytes(), &mut packed).unwrap();
            assert_eq!(inflate(&packed).as_deref(), Some(block.as_str()), "{id}: round trip failed");
            head.extend(((HEADER + body.len()) as u32).to_le_bytes());
            head.extend((packed.len() as u32).to_le_bytes());
            body.extend(packed);
        }
        head.extend(body);
        fs::write(Path::new(out).join(format!("{id}-{version}.bin")), &head).unwrap();
        println!("{id}: {} verses, {} KB -> {} KB", all.len(), json.len() / 1000, head.len() / 1000);
    }
}
