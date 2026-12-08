//! Snapshot tests over the benign corpus in `testdata/benign/`.
#![allow(clippy::unwrap_used, clippy::expect_used)]

use engine::{Limits, analyse};

#[test]
fn simple_benign_message() {
    let bytes = include_bytes!("../../../testdata/benign/simple.eml");
    let report = analyse(bytes, &Limits::default()).unwrap();
    insta::assert_json_snapshot!(report, { ".engine_version" => "[engine_version]" });
}
