# Lexa models

Speech and voice model files used by Lexa by NextGEN (https://nextgenenglish.xyz).
They are served from GitHub Pages so the website itself stays light.
The models are open-source (Whisper, Moonshine, Piper, Kokoro, ONNX Runtime, Transformers.js) under their own licenses.

## Listening models (`system_read/ear`)

The weights are unchanged; each model's files are only packed together into one file.

- Chinese: streaming Zipformer CTC small (2025-04-01), k2-fsa / icefall, Apache-2.0
- Russian: Zipformer transducer (2025-04-20), Vosk, [alphacep/vosk-model-ru](https://huggingface.co/alphacep/vosk-model-ru), Apache-2.0
- German: streaming Zipformer transducer (2025-08-06), [Kroko ASR community model](https://huggingface.co/Banafo/Kroko-ASR) by Banafo, [CC-BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). `lexa-ear-de-1.onnx` is shared under the same licence.
- `ort-wasm-simd-threaded.wasm`: ONNX Runtime Web 1.22.0, Microsoft, MIT
