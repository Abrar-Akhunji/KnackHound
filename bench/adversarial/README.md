# Open-world routing check

The frozen routing benchmark scores briefs the catalog was built around. It does not test briefs where the right answer is a specialist the router has never been tuned for, or where nothing in the catalog fits. This check covers both.

`briefs.json` holds 32 briefs across payments, infrastructure, ML, browser extensions, auth, testing, data and out-of-scope requests. Gold was written before any threshold was tuned and grounded in what the catalog contains:

- `accept` is a pattern for skill IDs that count as a correct pick. `null` means nothing in the catalog genuinely fits, so the router must not claim READY.
- `abstainOk` marks briefs where a weak specialist exists but abstaining is also acceptable.

```bash
node bench/adversarial/run.mjs --split tune --detail
node bench/adversarial/run.mjs --split test
```

| Outcome | Meaning |
| :--- | :--- |
| `confidentWrong` | READY with no accepted skill. This is the number to keep at zero. |
| `correctReady` | READY with an accepted skill. |
| `correctAbstain` | Not READY, and abstaining was acceptable. |
| `missedRequired` | Not READY, although an accepted skill exists and abstaining was not acceptable. |
| `shortlistRecall` | Briefs with an accepted skill where it was the READY pick or appeared in `candidates`. |

## Results

The coverage floor for the shortlist was calibrated on `tune` only.

| Split | Version | Confident wrong | Correct READY | Shortlist recall |
| :--- | :--- | ---: | ---: | ---: |
| tune | before | 3 / 16 | 3 | 3 / 10 |
| tune | after | 0 / 16 | 4 | 7 / 10 |
| test | before | 3 / 16 | 5 | 5 / 11 |
| test | after, first blind run | 3 / 16 | 5 | 6 / 11 |
| test | after the skill-coverage fix | 1 / 16 | 5 | 7 / 11 |

The first blind test run exposed a bug: a documentation link counted as covering a named technology, so Redis caching was READY with an unrelated auth skill. The fix was found by reading test cases, so the last row is no longer a blind measurement. The remaining wrong answer is a Firefox extension brief. The parser does not know that technology, and test-split technologies were deliberately not added to the lexicon.

On the frozen 120-brief benchmark, the same change moved confidently wrong READY answers from 14 to 12 (held-out 5 to 3) and usable kits from 65 to 64. The lost held-out kit came from withholding wording-only matches; it is now returned as the first candidate for the calling agent to accept or reject.
