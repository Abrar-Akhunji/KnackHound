#!/usr/bin/env python3
"""Derive KnackHound's bundled query encoder from a pinned Model2Vec release.

The source is MinishLab/potion-base-8M at an exact Hugging Face revision. The script
checks the publisher's LFS SHA-256 before reading the weights, then writes:

  models/potion-base-8M/vocab.txt     WordPiece tokens in id order
  models/potion-base-8M/weights.bin   float32 per-row scales, then int8 rows
  models/potion-base-8M/manifest.json source pin and SHA-256 of each derived file

Usage:
  python3 scripts/build-embedding-model.py <dir with model.safetensors, tokenizer.json, config.json>
  python3 scripts/build-embedding-model.py --download   (fetches the pinned files into a temp dir)
"""

import hashlib
import json
import pathlib
import struct
import sys
import tempfile
import urllib.request

import numpy as np

REPO = "minishlab/potion-base-8M"
REVISION = "bf8b056651a2c21b8d2565580b8569da283cab23"
WEIGHTS_SHA256 = "f65d0f325faadc1e121c319e2faa41170d3fa07d8c89abd48ca5358d9a223de2"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "models" / "potion-base-8M"


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def download(target: pathlib.Path) -> None:
    for name in ("model.safetensors", "tokenizer.json", "config.json"):
        url = f"https://huggingface.co/{REPO}/resolve/{REVISION}/{name}"
        with urllib.request.urlopen(url, timeout=180) as response:  # noqa: S310 (fixed https URL)
            (target / name).write_bytes(response.read())


def read_safetensors(data: bytes) -> np.ndarray:
    header_size = struct.unpack("<Q", data[:8])[0]
    header = json.loads(data[8:8 + header_size])
    meta = header["embeddings"]
    if meta["dtype"] != "F32" or len(meta["shape"]) != 2:
        raise SystemExit("Unexpected tensor layout in model.safetensors.")
    start, end = meta["data_offsets"]
    body = data[8 + header_size + start:8 + header_size + end]
    return np.frombuffer(body, dtype="<f4").reshape(meta["shape"])


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    if sys.argv[1] == "--download":
        source = pathlib.Path(tempfile.mkdtemp(prefix="potion-"))
        download(source)
    else:
        source = pathlib.Path(sys.argv[1])

    weights_bytes = (source / "model.safetensors").read_bytes()
    if sha256(weights_bytes) != WEIGHTS_SHA256:
        raise SystemExit("model.safetensors does not match the publisher's SHA-256 for the pinned revision.")
    config = json.loads((source / "config.json").read_text())
    tokenizer = json.loads((source / "tokenizer.json").read_text())
    model = tokenizer["model"]
    if model["type"] != "WordPiece" or not config.get("normalize"):
        raise SystemExit("Unsupported tokenizer or configuration.")

    matrix = read_safetensors(weights_bytes)
    vocab = model["vocab"]
    tokens = [None] * len(vocab)
    for token, index in vocab.items():
        tokens[index] = token
    if len(tokens) != matrix.shape[0] or any(token is None for token in tokens):
        raise SystemExit("Vocabulary and embedding rows disagree.")
    if any("\n" in token for token in tokens):
        raise SystemExit("A token contains a newline and cannot be stored one per line.")

    # Symmetric per-row int8 quantization. Mean pooling and normalization absorb the small error.
    scales = np.abs(matrix).max(axis=1) / 127.0
    scales[scales == 0] = 1.0
    quantized = np.clip(np.rint(matrix / scales[:, None]), -127, 127).astype(np.int8)

    OUT.mkdir(parents=True, exist_ok=True)
    vocab_bytes = ("\n".join(tokens) + "\n").encode("utf-8")
    weight_bytes = scales.astype("<f4").tobytes() + quantized.tobytes()
    (OUT / "vocab.txt").write_bytes(vocab_bytes)
    (OUT / "weights.bin").write_bytes(weight_bytes)
    manifest = {
        "schemaVersion": 1,
        "name": "potion-base-8M",
        "source": {
            "repo": REPO,
            "revision": REVISION,
            "url": f"https://huggingface.co/{REPO}/tree/{REVISION}",
            "weightsSha256": WEIGHTS_SHA256,
            "license": "MIT",
            "distilledFrom": "BAAI/bge-base-en-v1.5 (MIT)",
        },
        "tokenizer": {
            "type": "WordPiece",
            "lowercase": True,
            "stripAccents": True,
            "continuingSubwordPrefix": model["continuing_subword_prefix"],
            "maxInputCharsPerWord": model["max_input_chars_per_word"],
            "unkToken": model["unk_token"],
        },
        "rows": int(matrix.shape[0]),
        "dims": int(matrix.shape[1]),
        "quantization": "int8-per-row-symmetric",
        "maxTokens": 512,
        "files": {"vocab.txt": sha256(vocab_bytes), "weights.bin": sha256(weight_bytes)},
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps({"rows": manifest["rows"], "dims": manifest["dims"], "bytes": len(weight_bytes)}))


if __name__ == "__main__":
    main()
