#![no_main]

use libfuzzer_sys::fuzz_target;

fuzz_target!(|data: &[u8]| {
    // Must never panic, hang or allocate unboundedly on any input.
    let _ = engine::analyse(data, &engine::Limits::default());
});
