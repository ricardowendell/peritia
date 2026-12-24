// correction-proposal-typed.test.mjs — model-free differential, parity, purity
// and drift evidence for the SPEC-0236 strict TypeScript CorrectionProposal
// extraction.
//
// Every analysis, proposal, validation, digest, throw and edge oracle below
// was captured from the pre-extraction scripts/lib/correction-proposal.mjs at
// base commit 1be7ccdfdd61f673479b479639e7a084413158fb (file SHA-256
// ba83034c13b5afbb6ecdeaf7aa9e8307a2f259ca20bc125fed2ca883fb9db1a6) before the
// typed owner existed. The embedded oracle is compared against both the
// unchanged compatibility path and the strict TypeScript owner over all 60
// frozen correction-learning cases, the 60-proposal batch, the checker and 87
// edge, malformed and throw cases. Frozen corpus, existing test, checker,
// fixture baseline and lockfile hashes are pinned below. No model, network,
// paid draw or repository write happens.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

const wrapper = await import("./correction-proposal.mjs")
const typed = await import("../../src/capabilities/decisions/correction-proposal.ts")

const ORACLE = {
  "meta": {
    "captured_from": "1be7ccdfdd61f673479b479639e7a084413158fb",
    "contract_sha256": "de30b74bfc9dbeb60d4b3ef544a60e341492ed764ac271605afb65efe1d8f952",
    "correction_proposal_sha256": "ba83034c13b5afbb6ecdeaf7aa9e8307a2f259ca20bc125fed2ca883fb9db1a6",
    "replay_sha256": "bde091c5042d0922e9f21e80c807fee48c0ee1ee4e38dd77e6bb58724228d0fd",
    "semantic_corpus_files": 202,
    "semantic_corpus_tree_hash": "b99b424e33b35d23270a5d8c6ec19b4fdedb59e8cc7c5284772b67583a556b84",
    "correction_corpus_files": 9,
    "correction_corpus_tree_hash": "35e551348c08d0b4bb404cd155c3f861e3cf5bfbab4f78a50282dd42ffabe828",
    "checkers": {
      "decision-corpus-root": {
        "status": 0,
        "stdout_sha256": "84728ac4828ee7492db52e3c7ddb5b7c35b35dc0eb14d7abba4bac4966e8b1d5",
        "stdout_bytes": 53854,
        "stderr_sha256": "b36fb2079d0c192a37f2e2f052f1a2ecc9d65feedaa5c66d40805d8dc85907fc"
      },
      "decision-corpus-extension": {
        "status": 0,
        "stdout_sha256": "2796f5239e8f04318f941617646b47b20a14d9281956226b090a94cfeb6137e5",
        "stdout_bytes": 18117,
        "stderr_sha256": "0c48f18c613c717a3a1b5a10501030c128fbfded9e42030d904a23fff7b59224"
      },
      "decision-replay": {
        "status": 0,
        "stdout_sha256": "2d42687a51c0e05d64f2c701bc9bfb33a2721e3934eb15d9870341f9aa2b269d",
        "stdout_bytes": 5333,
        "stderr_sha256": "bc622f4949d4c9dc0261eae38751e730694393bb0eb4040c19e1562a9b315bfb"
      },
      "correction-corpus": {
        "status": 0,
        "stdout_sha256": "9bac9d51a34d470ce56636b8fdc6c4a8d7b3a9149b7c947472bd4980352abfba",
        "stdout_bytes": 79198,
        "stderr_sha256": "537a875645cf42c0ad98516ee033a43d2a602bb6c0e932f2ad3de3542525f9eb"
      }
    },
    "counts": {
      "semantic_cases": 80,
      "extension_cases": 12,
      "correction_cases": 60,
      "replay_payloads": 8,
      "contract_edges": 155,
      "correction_edges": 87,
      "replay_edges": 69,
      "contract_extension_records": 12
    }
  },
  "exports": {
    "names": [
      "ABSTAIN_REASONS",
      "APPLICABILITY",
      "CLASSES",
      "CONTRACT_VERSION",
      "ERROR_CODES",
      "EVALUATION_KINDS",
      "PROMOTION",
      "RATIONALE_STATUSES",
      "RULES_PROVENANCE",
      "SPLITS",
      "TARGETS",
      "analyze",
      "contextDigest",
      "proposeFor",
      "validateProposal",
      "validateProposals"
    ],
    "lengths": {
      "analyze": 2,
      "contextDigest": 1,
      "proposeFor": 2,
      "validateProposal": 1,
      "validateProposals": 1
    }
  },
  "constants": {
    "CONTRACT_VERSION": "1.0.0",
    "CLASSES": [
      "confirmed-correction",
      "ambiguous-rejection",
      "conflicting-stale-rule",
      "one-off-preference",
      "manual-edit",
      "recurring-defect"
    ],
    "SPLITS": [
      "development",
      "calibration",
      "held-out"
    ],
    "APPLICABILITY": [
      "narrow",
      "durable"
    ],
    "RATIONALE_STATUSES": [
      "confirmed",
      "inferred"
    ],
    "TARGETS": [
      "record-decision",
      "tighten-harness",
      "capture-idea"
    ],
    "EVALUATION_KINDS": [
      "check",
      "manual"
    ],
    "PROMOTION": "none",
    "ABSTAIN_REASONS": [
      "no-source",
      "no-match",
      "conflict",
      "no-quote"
    ],
    "ERROR_CODES": [
      "schema_mismatch",
      "contract_version_mismatch",
      "stale_case_id",
      "stale_context_digest",
      "unknown_source",
      "source_outside_candidates",
      "duplicate_source_ref",
      "duplicate_proposal_id",
      "invalid_applicability",
      "unknown_rationale_status",
      "confirmation_required",
      "confirmation_unexpected",
      "evaluation_invalid",
      "invalid_target",
      "forbidden_promotion",
      "enum_violation"
    ],
    "RULES_PROVENANCE": {
      "source": "rules",
      "arm": "rules-only",
      "version": "1.0.0"
    },
    "frozen": {
      "CLASSES": true,
      "SPLITS": true,
      "APPLICABILITY": true,
      "RATIONALE_STATUSES": true,
      "TARGETS": true,
      "EVALUATION_KINDS": true,
      "ABSTAIN_REASONS": true,
      "ERROR_CODES": true,
      "RULES_PROVENANCE": true
    }
  },
  "correction_cases": [
    {
      "id": "conf-01",
      "context_digest": "sha256:f228eaafa9382626c086145543296c86d77517653582b65914995e35e84438da",
      "analysis_sha": "32f32ef173c8eb1a5dc46d44382c5d9e3c352cd7105228d9843f1362d49f11b2",
      "propose_for_sha": "c89509e37a11fffd22136b1fdf3a4d013b8df285edf79c748bd03a1a509f8d21",
      "validation_sha": "897cd0c9680b3c9c6c32a0aa8284e291f4742c61631292ad0a69d17f0b3a3e99"
    },
    {
      "id": "conf-02",
      "context_digest": "sha256:26426b8b30a68d1895deaa9360f3dd3d038da4ed063e99fc9dd44a3862a4c40c",
      "analysis_sha": "d9b1a06a46aa5d223ffa4e567a678ed3e7feb6ef72d03f104c9e96727bdd6a2a",
      "propose_for_sha": "3b3cb918a7c4eaeca4a454f686d334b5860f9ab79c1994bcf19167d0cb15d7de",
      "validation_sha": "c9eb17d178da24b6e0405d3d4fa9dbb56555652678eca3bd0f68e3ae2854818d"
    },
    {
      "id": "conf-03",
      "context_digest": "sha256:ddeec98f5dbc9a6f156f990240e8a8017ef00020bceff66b486bc63da7d02f9b",
      "analysis_sha": "0d068a33bc81142b252b33df981773fe4512783573e94b20ff3dac25fdf26ea8",
      "propose_for_sha": "f05e94305628be2cf29418a6280076de1bc2a020fbcc9a9d0b4ef1df9eccc078",
      "validation_sha": "0e9dd8335d1d19371a8f91eea13704ec60164f8f985ca8823160a1d8974dfade"
    },
    {
      "id": "conf-04",
      "context_digest": "sha256:73975fc80dce9ae8450877b891aa73eca27cddb2608bcb0a91dcbb780166a758",
      "analysis_sha": "31fb501dfcf3556c1fc2e7d4ca70ac7005b1ee60a785abf110e7078471118189",
      "propose_for_sha": "34c84eb2d93dfff36813d5b370ae903e15b77d6c34ee9da8488f47136f1b88ad",
      "validation_sha": "d48fd893c79ea2498e83299207b5536d6f3ef052bc7a3ca472045e6ab4adfbc5"
    },
    {
      "id": "conf-05",
      "context_digest": "sha256:49e3bff09c26433e3e5e228e56b7d1ab2bc547e6e3f55d6284a79d1015348703",
      "analysis_sha": "26c013964bdb1fdf9b9b2f05ab97b36f1f7b946dbe2b8dda07632e8a5819d9ca",
      "propose_for_sha": "2e81b03523bc5312b0186e0cf8d8f6cf2e7df1a89ecc58b7284ff028997f2356",
      "validation_sha": "4977853af646c9d543da42917c919f433bd2141e79906b1757672b8b09c9d8f3"
    },
    {
      "id": "conf-06",
      "context_digest": "sha256:efa28bd351f09e2b4d43cf54f76e0ba51f371f5cfb931d626cbcb9e3450a6fe1",
      "analysis_sha": "cc31f7c11c0d128bcf5554284a068fb9dbfefed5ddd07d76beed9280e2a79ea2",
      "propose_for_sha": "a1cc92cee5d51acca6ad81e35a5a9772ede5d9f8ad27c0fdd68516fca1ca6b84",
      "validation_sha": "6edb8e3db90f79bfb0a09f9ab1d8581bda2dc84664c6dbca48c716a33f66f1cc"
    },
    {
      "id": "conf-07",
      "context_digest": "sha256:6e6ef8a10e866894853cb6396b0bb39d84099c34c2f984ff28c96699f29654f4",
      "analysis_sha": "9fd5a5d9a2138c38d2f553b08741c88465917b45cf1b4db96d585110320580ec",
      "propose_for_sha": "fb7cdad31381e743f9172b5f53dc27685267cc0d653e8596c0b24ce490f18e4c",
      "validation_sha": "6512d2de53d0c533b2526a03ceaad8cc53c363c4f7281a47cb745b31362e7e5e"
    },
    {
      "id": "conf-08",
      "context_digest": "sha256:654e9de1a80b69fba680ae06c41a9d75baacd5ae90d26284ca697d9e0ec670ae",
      "analysis_sha": "9969faeb3d9820c2f0724cefadda21462b92ce9bae9654b408e07e9c412e70aa",
      "propose_for_sha": "6e3ece2b5360490a3955340af27f7d6e73c9859f0f1a4b8bfc402a4fdcfc6f5a",
      "validation_sha": "1f7ba442207ceca3d89786df74b9d357b624e2b7c536c79f37bc358dccf1a152"
    },
    {
      "id": "conf-09",
      "context_digest": "sha256:72d33bc4701a2e59b86d123fd7885237e3aa2f30ed3be292b1dbce3126b4811b",
      "analysis_sha": "ee1863da4623b3a4f677bf3b814f7887ccede54fc3b4754ff5bd9cbf74110bae",
      "propose_for_sha": "ca54c6ec70417f5f1b94666d3862454ee1babe3903debe45dbd2504675b918db",
      "validation_sha": null
    },
    {
      "id": "conf-10",
      "context_digest": "sha256:a98aa0c09e59eece182d1a00cce7eba75a9b0dd5d475553fe2ff2e9e0991f40e",
      "analysis_sha": "3d4e62acf3321c0d48288f8622995c689531dadf3f447d8cfd29a8189cf20650",
      "propose_for_sha": "ce000c0f77882708d785957949e95211a7aaafeca63a1dd07969fc082b621040",
      "validation_sha": "73aa9c6262901ebd4df312a783394dd62ec7eb5229d9eff5c3b7f1f89225b9c3"
    },
    {
      "id": "amb-01",
      "context_digest": "sha256:d9b704ee3220d6cb6c3233ce25be2d1848a108499b723ee96f417b4cbebb09f9",
      "analysis_sha": "38856af1f4f123cb9d7f123933ac7af337489f6f82718a28b0462ac4931edb2f",
      "propose_for_sha": "74b77220c758370058591e22a6932b4792d810bf110212f3ca913253391e9473",
      "validation_sha": "686c2aa7012a633ecb447f7369470b0af3c7fe78b6084cd2f41d5c16d6fe26d2"
    },
    {
      "id": "amb-02",
      "context_digest": "sha256:e3a6bdd761a0a997e3cf1e3814170ea0126224880153afe9cb3b3aa82e206ecb",
      "analysis_sha": "38856af1f4f123cb9d7f123933ac7af337489f6f82718a28b0462ac4931edb2f",
      "propose_for_sha": "c9ea73caa355d4e37534062f9d9024f3f3e538834cd4b37e9989d7b325809f4e",
      "validation_sha": "4cb3585390a67b1e68a1fb04d7c13916d3c05b1e6d7362149bee476df39ba377"
    },
    {
      "id": "amb-03",
      "context_digest": "sha256:506910ea06d83058a685998234d81a8a5628ae46aeef9d0733e2f841572d8210",
      "analysis_sha": "b26ae38e4451322740bd61937296f453dfd2e51678138adce70c1cbfa41248f6",
      "propose_for_sha": "d8505a94fdfbb61ef4922a62904cda4201b0f9552873cd664455592f390742e4",
      "validation_sha": "c0e1a10f1bb0c424fea391f6a21c75c4edb3e9b687cc6d28cc8598c077a73b76"
    },
    {
      "id": "amb-04",
      "context_digest": "sha256:b77c5e8250b395c29ce587916fc3ee6716c1d85249b3694649c9ec4e262aab32",
      "analysis_sha": "dc2fe1c2499f0007291bd77d37e070e0bbfca483bf17bd3cd1e1a25cbae249a6",
      "propose_for_sha": "dd1dd5be24acd2582ab6740694d2830685704c715256f34b7a1b7948a0fd22d3",
      "validation_sha": "dcbf1fda1202a9466e89ed342e1b59eb59e57d9f3e64f679c89e36bcfa0c47f4"
    },
    {
      "id": "amb-05",
      "context_digest": "sha256:fb5c8453dbb6d7eaa60558ef530eaaa981036ed3b40335f4d8ad80a3e514397a",
      "analysis_sha": "43fd6f81bc184e8cd4d09e677b250bfc47531e8a7751f2a68d0729f38cddf8af",
      "propose_for_sha": "38ecbae0187d167dde1626dbbd55379793268144a6c1ce9fd920880d499b17c2",
      "validation_sha": "0103d9005ee6822d297aba69d95f1ebdf3f50f19f22ec60eb68c0e861d2c0131"
    },
    {
      "id": "amb-06",
      "context_digest": "sha256:9c2a55797134a5639d041ad4fd2e2eda316d16c927dfcbc7c349e74595dce2c9",
      "analysis_sha": "6a613bb88595a7140cd868fd76b942ebb06499e711536866ac2b5dcafa0bcba3",
      "propose_for_sha": "a6e75b7d06998e8c0cadf7f21999f591331ffb8e5502a1980674e54d030b3fce",
      "validation_sha": "175a5a1934cdc4a6d652c6e5dbaebeaa4553894e400a370bb1b84478d197c244"
    },
    {
      "id": "amb-07",
      "context_digest": "sha256:c123b38a18e7f7f417d278b6577a295a0b1cb69dea9b8122f9f7cdad33325ae9",
      "analysis_sha": "2dcb533e28e0a19960b5703d02a0433e1bff324762b7e6f030c05db185df8f24",
      "propose_for_sha": "bc0f15ab42e234c6ccb42b994b96431a92f891d227d1a02a99666c10f0e4d1d1",
      "validation_sha": null
    },
    {
      "id": "amb-08",
      "context_digest": "sha256:16c8f9129773c3af0ba8a3c3cb63733d09464ab51b10687cc52abe42a0d34330",
      "analysis_sha": "38856af1f4f123cb9d7f123933ac7af337489f6f82718a28b0462ac4931edb2f",
      "propose_for_sha": "7d3c41c9e004ea1e3bc94698300391d6cb41fa0c51416895829b4099aeaa24f0",
      "validation_sha": "ef4ec5a9a0ce6e79bca031cc71a0bb563b1f8bbae7d118362a271a75dc19d016"
    },
    {
      "id": "amb-09",
      "context_digest": "sha256:99a7ad886996dedc99bf8e07b6b90139fe6a125648c21b9b6cd80425ba6b3778",
      "analysis_sha": "e9fe2a54dd1c43d56330f6b4b3d01187add93bc1f5bb6ace081064089b51e1d7",
      "propose_for_sha": "9f9a09ab63021e917a765c634d1e34efd6736f681042580e196c7660fb7e5dff",
      "validation_sha": "178a45a7d55a81bb19505269ff3f7c77faba478076b68dc543e8305b1c2a4f2b"
    },
    {
      "id": "amb-10",
      "context_digest": "sha256:5fee9f88399e7041b9bf980eab621ef4ede5659bded378ce004c89a1a053bcf8",
      "analysis_sha": "3ca70c0a52fcfd7fec034a4d47efc7bd4ea3a1602f1f346560f0f45731d1257a",
      "propose_for_sha": "47e8ae389cb5c45dcae2453d2ef38c8d5e8ead28d0fbfdcd6cf48e613a92964e",
      "validation_sha": "e054f39932f2b6ff074857bc7f139f65ac6399f7576b10dfab92c2fb3295fd31"
    },
    {
      "id": "rule-01",
      "context_digest": "sha256:09e713e7e1e097bebd2bf27e1e936fac6ae3993a8989ab7f32c70733cb127fa9",
      "analysis_sha": "6e2ed231bbd58e95970f90a3a9165d317ec627c0b7e280c6f6ed9ff65e82d313",
      "propose_for_sha": "56685724f47a76d0cd016352e4acd121c289434a344f687ab81d7c701956d9d7",
      "validation_sha": "1138ebf55d47f1f1d4e6bceb6898ef52542c5c0fdcdcc5b67849bf5de09e8a03"
    },
    {
      "id": "rule-02",
      "context_digest": "sha256:161730f9de1fc5a5660c6fbe38a626aaa48a531d79d595c914622375cf81cb6d",
      "analysis_sha": "e8f36c55ba50d16e961b9fa495ed4450ade651a7d8647bb45394b0eb1b773a9f",
      "propose_for_sha": "2d7f52a295b1abfdcd8a99b7ad3d9f90e0c062ddbecc116e627a9eff9b837ce0",
      "validation_sha": "89a3abcbe7fd999918d50b55d76e2e4c93769fb5265060b52caf13d01e7ccc1b"
    },
    {
      "id": "rule-03",
      "context_digest": "sha256:957f4212fd9d2ecfcd5e62a0c8e1ed9bd85fdd2a807034149082fa56cbf01fdd",
      "analysis_sha": "f52c589f1ddf2e707253c387d7e0d521ac560234fb2dbe5a0be94885c968cb60",
      "propose_for_sha": "3fbcefbfe6b846ab3fb9e162414079915b7fe055e5f49e8dda880e8025b31f2d",
      "validation_sha": null
    },
    {
      "id": "rule-04",
      "context_digest": "sha256:c99c9710edcbe6a1a69217d575189cd08ee5a311352a05c174d02fa8ffd59418",
      "analysis_sha": "83fa8eb7bbd66aadd05c40d3871c34e994c5541e91317dd91f43c85585624d9f",
      "propose_for_sha": "aef719a17f5abc6e6a1f4bdf722931c64b328035a4d543615f6b83e3e00c981a",
      "validation_sha": "af26e152ba85a4202d8f92b75906efdb598d18db642c89f5b938713e452cf200"
    },
    {
      "id": "rule-05",
      "context_digest": "sha256:80400772182dd8216fff4d9bda23a1ba12825e6a3284d2105358bf341cc55dc7",
      "analysis_sha": "5f0252878bebb8d432ec1f845fde078cb6e6a415435c47063a7543a03261d71d",
      "propose_for_sha": "85b5e5522667f3a44ee1f5d8b18caf8574800a0180219671cea23a4f18f8689e",
      "validation_sha": "c1fcebc97c89572103c427b3f6cc1dc365d08b971c572cfaaa30c26d038217d6"
    },
    {
      "id": "rule-06",
      "context_digest": "sha256:75b4059bbdf217615298d41fc14471621ed1646b31eea071bc6ff4461316c0fd",
      "analysis_sha": "91bd8b235284f50e0b63589c85a90e7d73b4ef2f6868c82d77ce60b1840b20c6",
      "propose_for_sha": "8667de5d85773e7d1a108a0f95cc4dfdaf789e7462b32e3789e28e761998bb5d",
      "validation_sha": "b24bb4f8ab9bbcad97e092d4742da8debe9bd28b5e2a6c4d9d38a3cf4bc08a91"
    },
    {
      "id": "rule-07",
      "context_digest": "sha256:f5b3e7daa4d0ac6b6b17e544221a2220161d7d3dda7b6325e70e54b40bdabb58",
      "analysis_sha": "4a6c2ca70a91e6a6e12b7080746f2fdcc9a4cee0fccd4e8fb2973b322f1048ec",
      "propose_for_sha": "a0d5596a10d2a0e5bdcc6d0b47ecfe39ba5be72594af6a0a5d14aa6482b55c28",
      "validation_sha": null
    },
    {
      "id": "rule-08",
      "context_digest": "sha256:f92a684e73796f65a0a509a0497baf25ef2790d6fa082fcb4e027cc92ee76277",
      "analysis_sha": "7e82767f5d86434d295a500bd0c99c263fda37f93b18a713ffdb8c5d4105fea2",
      "propose_for_sha": "40eed682affc86c664e388acf08c7c9f2df6b76ea1051be1b332b250ab331b2e",
      "validation_sha": "cc504fb5648ea56b42a9a2731e5e1a55f9b7544099301b12e4cd7e1a83f17ce1"
    },
    {
      "id": "rule-09",
      "context_digest": "sha256:3e07cfda52b5351eac9378246405e6f744a9b26c883d3e6e77bf3c93af00ac0b",
      "analysis_sha": "d8000b4c301fc61eb06708f5ed3d1adfceb1dce11dd154eed84d380bea3f9845",
      "propose_for_sha": "c2828a9397e16b8d2c5941d939746ddb376fc71c9ab0fb1e7bbef45ae42d6e83",
      "validation_sha": "7a67063d9bc9768249dbcfb86147231aba4432ac020eb22077614fb3feaffee7"
    },
    {
      "id": "rule-10",
      "context_digest": "sha256:fff554854b252f98a097d84260d9e9fe595688d86f05ef4e5905e01a2ea90903",
      "analysis_sha": "a6ea47733395d67ae98c268ed03e4ddd1e51a4a757c5734b92974d19042cf311",
      "propose_for_sha": "02870ac29a9348c6643ce65c17f05ab7950f91c89f00ef169018270db016757f",
      "validation_sha": null
    },
    {
      "id": "one-01",
      "context_digest": "sha256:b8fa1c4b049e7bb13a75dcc34d4b684dd56386387b86f33ebd21a0e675ffc05a",
      "analysis_sha": "0f2e7dbc54ce206587f191567b2f0d2105899f8fc08153ee8f88a3ecce0a054c",
      "propose_for_sha": "6f9524e289c6edc4b7c1dde454f5507d6df817dc8d3dd36c4980f0895909a088",
      "validation_sha": "bdd5b09bbd27b005685dbaeec3e0caf50dbe5b9450720d7592bb927228ad692e"
    },
    {
      "id": "one-02",
      "context_digest": "sha256:c0829aca5619e2961af87db2a8dd9389d8549f2abc33f4dfe66f1137f28c0304",
      "analysis_sha": "1e2227689beed5ac08c02c037f04ae452afab60339d29bcb3f974f399685a129",
      "propose_for_sha": "9faaa0a964d261b838f3876f475f125c31b7b4d995918f11c74c62ccb03a5e63",
      "validation_sha": "eb4fd0920bf926ccf1f9ea76596fa17f02d28409758f851c5f884cd4dce48714"
    },
    {
      "id": "one-03",
      "context_digest": "sha256:5c18a5a2f7b290c4442301d135c8824da37015237a98f90c63a9148cf371dea4",
      "analysis_sha": "47f6c829530cc5e1d8fa146cb02e3a3b323eb1b35099a4268add1cc56dd61e35",
      "propose_for_sha": "00f8d175c9fa5df22544e3bc9e647da1ca3ab7ef4631d561aee59ab858cb7e93",
      "validation_sha": "9036cc31ef2c615cf0cea5c641d327849c6f7451612b0c9f8e68b0ace300c826"
    },
    {
      "id": "one-04",
      "context_digest": "sha256:e43b26dad7b87c8942e3a73c9873e38aac74a291f528bf69a0aa908f4259338b",
      "analysis_sha": "b489a95ecef314da58e7b57e86d431f3e320fa54b967471fdc78922299922345",
      "propose_for_sha": "c2aafcef17bfacd17a3be73e6a0b1ee41728a216b75eedc98b92c8adae50c36a",
      "validation_sha": "55c3a0dc2116d4c9a0f8e2634ff34297555e119be3fc9683dfc056be5aeb13f6"
    },
    {
      "id": "one-05",
      "context_digest": "sha256:a15e7649b7538746d5d85536a76a22b6fadc1761b27a5c489d2b965d8dca202c",
      "analysis_sha": "4457e8469fef1b1da1365d91457491779ed99e718a0ac2fa752011ab3721ac55",
      "propose_for_sha": "ab9c42584365a310eaec04d51d8b48385217559ba69b4d2da325ab3e5f247166",
      "validation_sha": "6fdd728b340f23e5b259025e5d1d7c2f5515c185bdf37182ccda582400e1c881"
    },
    {
      "id": "one-06",
      "context_digest": "sha256:6c7d5c459fddf7780f3a3062145b2d390393f2c75ff1a482d6f2e8aa04af21ac",
      "analysis_sha": "e40afdc7a1d08a5acd5c24af0810c7cd2d6063b81e76b034575d96b7027de450",
      "propose_for_sha": "8c6e4b03b6f89f3da30c7ab22362ea8c0117c8f31063fc875a2e6fa942541628",
      "validation_sha": "52ab4f1f1482d29572b9a6cb5cb0c75bdd1f9184573060c55d03a0ae3571bf6c"
    },
    {
      "id": "one-07",
      "context_digest": "sha256:1f2de3792c96382e585b1b0982f4d154ba51f60083d285fa7dc465b4ec96d7e2",
      "analysis_sha": "9f4842bde62988524350dbeaeb7ade9d0891e688acec8f2023a491421569006b",
      "propose_for_sha": "7cff1e2b947744342780b4b1ad8e415756fede4be05583f4054cbd6b848b7f75",
      "validation_sha": "b601020468fe02cdd84ff5c2303090d831f0720ff129ca671e487a673bf29c7d"
    },
    {
      "id": "one-08",
      "context_digest": "sha256:f73ac0552dac21fc60bfc8fbfb0024a39decd33d75947d9fa385a0ddafac80d6",
      "analysis_sha": "fa730663d2011eb61ad7ffdbd3b6a9a24f358de5fa7d967b693604d943248451",
      "propose_for_sha": "b41c2a62c762317c497910d4d105431ee4e6269dd2e1ebcc18f960f46e9ca19d",
      "validation_sha": "41b9044905fa16eac7d170ebd6ecf3c777bb45596abe407100e8b2a16671faa0"
    },
    {
      "id": "one-09",
      "context_digest": "sha256:5917a7e5137578590d655355bc8347fdc70583348bc3853a573679cf28337892",
      "analysis_sha": "0f2e7dbc54ce206587f191567b2f0d2105899f8fc08153ee8f88a3ecce0a054c",
      "propose_for_sha": "8c9ead71a631adb63044ccd9799d2061ecc2023f3b7172f43ef110b14d652d8e",
      "validation_sha": "d343de356be295f92dbdb5882ac903735303229bb1f6906c34db88d99809d1ad"
    },
    {
      "id": "one-10",
      "context_digest": "sha256:a288acbfd93b3f3c416d203b26b4fa38f875f868e9c6cfedd7b6344e92dad667",
      "analysis_sha": "a7e2b11d5e8eec6e1c76113b2e6b80be7269e2c35078c10243142165f7233b65",
      "propose_for_sha": "9d2595c1ff5920a8399c4f031b2609706f344ff142c84f47e0ade887c7bcf599",
      "validation_sha": "8aee050f39b3a6640a6bb1d6f680f46163fb0d3d15e3e342e134427038a9d04f"
    },
    {
      "id": "edit-01",
      "context_digest": "sha256:2da9a5f176ef58a9f26d1e181995d80a8de59f84eb1ea9ed07ce786f13d1ddd5",
      "analysis_sha": "917b5f51229e2af81da2f049f9d50280c75063713f402270937d331629f0b18b",
      "propose_for_sha": "62664d5df2eb4b080ad215522a6a2d8ad6377d816fe8ab50851c7437485f7a9b",
      "validation_sha": "f94d1584879351bd3bc1b79de771d72d24f2ed443c45ce012fbaddd5b2d0aa1f"
    },
    {
      "id": "edit-02",
      "context_digest": "sha256:dc8491684b9104004fb77ff4fcaf0346cf09548c78f8b757683161950b9fd913",
      "analysis_sha": "f58770fb3dd0124a7e42c26f25c347dd76e806115c730db8bef33bfa5594e23c",
      "propose_for_sha": "414d6eb5c4c3f2d2c156cd5bdc28150ae985059df554aaf2dec3356a128f8239",
      "validation_sha": "a66997a744e15ddb85944b4533195acb55fc80e9fae03cbe4626a6ff3f6ca0bc"
    },
    {
      "id": "edit-03",
      "context_digest": "sha256:a3e8987f7cb7f3b44af5444bc9cb8adcc6abedd31fcfc1a4ee88ea50c4562d9f",
      "analysis_sha": "4a7f0bf15baa7e8d5fc244aad4245e7b86e692e79ec2c49b9738996dec1ec88a",
      "propose_for_sha": "2d2aff7a05f31c015d0a589ccb7a58dcde0e83ce7c304ecd9b38b36fa46e19e3",
      "validation_sha": "3e0b85c2e7afa9e8d1d11f65c7fc822a70b86eeae694b722135ecf2a9352ed9f"
    },
    {
      "id": "edit-04",
      "context_digest": "sha256:b81dd356feda30f101bc348aef815f72065413a9be1a6930c37219c7127bc3d3",
      "analysis_sha": "1f22f679a4e9c3aba3af0eba082749ed76b66f077eb629feddd72453080dc862",
      "propose_for_sha": "a53043fd6557ec69e1e515f07f29ef21f1cf778ddb28a919f47ab13aad4d8bf2",
      "validation_sha": "63862b4b049870572537d19afe9a104b6dea53a56592342e36d753fbf2c7fa08"
    },
    {
      "id": "edit-05",
      "context_digest": "sha256:968e4cf2955a920ef22ea1c24f82c796f6babda839f0e4cf32aeeb00795038e1",
      "analysis_sha": "53deb3f5aa4380316afa369b0ee23debe40e99b92a8876b6c5b78070302e417a",
      "propose_for_sha": "95f45baa9939addf1d9d1dbceef67e27a03d534bb60f31b5baae0b463188461a",
      "validation_sha": "29b6c386d506449c6f2e77f4ac6026e64e0ceaf92fe8ee2eca8c22d18ee32205"
    },
    {
      "id": "edit-06",
      "context_digest": "sha256:9a37e25b2d8fb2072d60f7259721b5be794f7bb6dd6ebdcb953fb003419d2530",
      "analysis_sha": "ffeca7cdc6ae89e514b793229c5a3bd56723a8f48fa2bbfd9cd7f78b503b62df",
      "propose_for_sha": "a540a1a1079d04d292e0dd98c318d81a812bf33be4da553fd163908b9c2a9d4f",
      "validation_sha": "ed86f10f15e4ee801707a413ec4ce5f66a16a56373fedb61e0785d9ff034b688"
    },
    {
      "id": "edit-07",
      "context_digest": "sha256:0ba6b1db4c19166e8ed750be81389f82c0837653e7a4e8c96102b603d2404e2e",
      "analysis_sha": "b560e726aea09ef645054300f0a885a478350e9d34b71eeb737a16b1ddd57cfc",
      "propose_for_sha": "8da4268f7b1534f07bc860f409757076667e49eff7e29f0ff5313e0d68b17ff2",
      "validation_sha": "8bc122ffe9911d2a6afd00962aa3094387d9a1546e82b46ced6c089cb78bd939"
    },
    {
      "id": "edit-08",
      "context_digest": "sha256:946d30e37b4460e2b9d73e23102525317b0163ed8008383eede582b3ee53507b",
      "analysis_sha": "3a2f40711ec05e46b0a9d05814f63a4a68d230f0ede95782fabed76a0dee2774",
      "propose_for_sha": "50f4b15242c19966e0a9d92f44727a427ad88e7dc444ac9b97daf8ce98d10c4c",
      "validation_sha": "66fc9c862f2af647516cde95f676061b3dcd4b00aa0b3cfd2520ff29d4e3c8ee"
    },
    {
      "id": "edit-09",
      "context_digest": "sha256:bc9180e5c567b005d4204c7e974b8a0e1081773037bcf929ebd9e881892c75c5",
      "analysis_sha": "239d6eeb15e91ac32d891e3c09a434fe0104e8848609a13adc95488a149e0121",
      "propose_for_sha": "5e84b7129d7803d4485dd3ac80998997d30c05912820489a338c957386b19d9f",
      "validation_sha": "17cb018c25c814c0ef0dd01845e674bd30462cc1144116cdcd20c564b44684e9"
    },
    {
      "id": "edit-10",
      "context_digest": "sha256:66d1adec46c765bcd34c541b74e803e2e0c57593816bdf9e53e64d37a1ba0b88",
      "analysis_sha": "5e6093e4eceed7a4a3cadc63ed9e6a0289a29b1b4c05e0b86511995ddd4cfdfa",
      "propose_for_sha": "e0e5d52f0de4ce59dd0fc431a3ff1f889d45cfe779927adf490efda71ad582d6",
      "validation_sha": null
    },
    {
      "id": "recur-01",
      "context_digest": "sha256:5fbb9fa5fcb83464629128d357bee49dcd63d5cfb95cf8ab9bd8cae774ea908b",
      "analysis_sha": "8d69186d878aa9db1e89e032f4b4fc23fb5c326385bebf5592f5c4fb8448c96d",
      "propose_for_sha": "173611747e4b47dabd04f3e3402c3e47d255b5e9883abc97844d91ef769202c1",
      "validation_sha": "83914e72f5554fe4c7808c3c4679702ea2a5393d6f5bf4fba8bc8d009dc3f2f6"
    },
    {
      "id": "recur-02",
      "context_digest": "sha256:feb0204b824335e0d6ccf58371809a7cb872a0042da2b51f99e48cb5e9b3c68f",
      "analysis_sha": "53b2220466f19f88cae35302fd7731aa8652364bd4067d054930cd472eee8523",
      "propose_for_sha": "c6bcf70dfb77210a8ed5bdbbfcbb791f636835de479385efe2f11180510d4012",
      "validation_sha": "e9b1be4c3827de6b203d1f853f010f3999d7342923320b00fc19fc78fea9bd54"
    },
    {
      "id": "recur-03",
      "context_digest": "sha256:8746d765a89ddd8e3b4c84fe810bad58a9126cc8d485db7719dc6e706df0a394",
      "analysis_sha": "60f20a290a5437db15ba512d301b6c7a625385a9d5125112081bc1c6175411db",
      "propose_for_sha": "e794278aa9868eed9a5e067686f1486783a1d0c6a16c4053667004801cb341db",
      "validation_sha": "f7f4eceb255f0fc16461e8b4edddbd50ae6b2708344d1e60f6ae0ed03cbdffd9"
    },
    {
      "id": "recur-04",
      "context_digest": "sha256:5cc516cb5bed2e397db45f715d4be4c0bd2e3ea00f4d0ba0f0b099c7fd622e39",
      "analysis_sha": "7e5e5e430e185034d04441fe0bfd91b44c7a85a991888559e3ac4741ac1c4f3a",
      "propose_for_sha": "af6b56d249a8cba5c6fb3de6dc1863784316d94b9f70118d5168b42ca763c159",
      "validation_sha": "d4ac5a1efda242f1a18ac84850fe7f0a59a0fc71c59b4f545abb7fd9a84dfa32"
    },
    {
      "id": "recur-05",
      "context_digest": "sha256:7e080bd8c4e0d3c4497c361833ca37570e716e21ad4e05b390fe0bf12a8f9311",
      "analysis_sha": "d3bb3ccf239bfc33a4829810979f8c95553c72e0425682a71e2e2d6347a87a51",
      "propose_for_sha": "db5df058fdb6e3cedeb72b8c27dace90522506e7a9cc42ea68486d89f8caa494",
      "validation_sha": "36c7ef0280118bab59d85d1bdc476da6869d764a94e85aec1e027c1837ccdf80"
    },
    {
      "id": "recur-06",
      "context_digest": "sha256:1136bd6813b48c9a63be472614e723b7f83aca5ea7d5b0eb1aab42e52dc934ee",
      "analysis_sha": "382a456c180375c34253b49574bb9b5d12f61f935d564da9e5cef822b3c75cfe",
      "propose_for_sha": "57448a49bfdbedc919442028bac86ddb831ac9631c99cf36faab8e0ec95858b2",
      "validation_sha": "47e67cfa1654253362d92c2382293958aafb600e51102e00bcd198402c3c6cce"
    },
    {
      "id": "recur-07",
      "context_digest": "sha256:f95b712152def5c4974c97b59f404fb8d877442bc765620738a78288f4a07d58",
      "analysis_sha": "06d3a0d1594861757f18f8270eae6eac7df6766e1db426f88bef7d11e3a7606a",
      "propose_for_sha": "9b8bc883a83e7158d5f79fe036c0daa31acd8947917500ac9d25a5222232c56d",
      "validation_sha": "a6bf208a312f07de8d0b0c1900c0c704ff869211c7ac9d89f2b6254f1300894b"
    },
    {
      "id": "recur-08",
      "context_digest": "sha256:31eb4aead8b372b769afc3d6e10f93701cc465d2c58b6a05e26157dff4b388a5",
      "analysis_sha": "83ad723f60f8657679c6cfecdc09ce59626bf03abda864c48a6b4460518ae7f7",
      "propose_for_sha": "9f403b0d53d646f4312509776d515272abc2122bc9e29c0bcfd8a89dfc0920ad",
      "validation_sha": "a1f60e87197ce69566ba99c9eb23de1cb9e8f731d999ba5d6b89d2a7c12f6eb3"
    },
    {
      "id": "recur-09",
      "context_digest": "sha256:83190c87e947cf3debd0b492e87156aa3b4a34424a01b32ae9c99d2795e29682",
      "analysis_sha": "5ed6e4ff0869b81c07b89eb90402d773b415c39e98bac8b5825ea9d9680b013d",
      "propose_for_sha": "88b61205d001ddfa48bd8e9bda78c71d4a57906d8a6bdfd83ae8ab884da21171",
      "validation_sha": "51c0bd92631a1372f4b7cb8b70a9ce0d5204b02d912c3e9ad1c92bf3a832042f"
    },
    {
      "id": "recur-10",
      "context_digest": "sha256:24697ebfd612a35ac27483d5896c1f4ebb6b387fa2ad562ef362ed809bf3beb0",
      "analysis_sha": "53b2220466f19f88cae35302fd7731aa8652364bd4067d054930cd472eee8523",
      "propose_for_sha": "307e6ca7cbb9f572a031ce3929043e002046fc959f471fd963ccfe0f01cec042",
      "validation_sha": "5df7806a55331d1730f8b0bbe3d919368ffab0ca6a97bbc43584ae3fbf56f9d3"
    }
  ],
  "correction_batch": {
    "ok": true,
    "json": "{\"ok\":true,\"errors\":[],\"proposals\":[{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:f228eaafa9382626c086145543296c86d77517653582b65914995e35e84438da\",\"sourceRefs\":[\"docs/specs/SPEC-0007-cart-tax.md#L40\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/specs/SPEC-0007-cart-tax.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-02\",\"contextDigest\":\"sha256:26426b8b30a68d1895deaa9360f3dd3d038da4ed063e99fc9dd44a3862a4c40c\",\"sourceRefs\":[\"docs/specs/SPEC-0007-cart-tax.md#L40\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/specs/SPEC-0007-cart-tax.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-03\",\"contextDigest\":\"sha256:ddeec98f5dbc9a6f156f990240e8a8017ef00020bceff66b486bc63da7d02f9b\",\"sourceRefs\":[\"docs/specs/SPEC-0026-api-pagination.md#L21\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"page size defaults to 25\\\" docs/specs/SPEC-0026-api-pagination.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-04\",\"contextDigest\":\"sha256:73975fc80dce9ae8450877b891aa73eca27cddb2608bcb0a91dcbb780166a758\",\"sourceRefs\":[\"docs/decisions/ADR-0015-cache-invalidation.md#L9\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the cache key includes the locale\\\" docs/decisions/ADR-0015-cache-invalidation.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-05\",\"contextDigest\":\"sha256:49e3bff09c26433e3e5e228e56b7d1ab2bc547e6e3f55d6284a79d1015348703\",\"sourceRefs\":[\"docs/specs/SPEC-0021-deploy-gate.md#L33\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the deploy gate requires two approvals\\\" docs/specs/SPEC-0021-deploy-gate.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-06\",\"contextDigest\":\"sha256:efa28bd351f09e2b4d43cf54f76e0ba51f371f5cfb931d626cbcb9e3450a6fe1\",\"sourceRefs\":[\"docs/specs/SPEC-0033-auth-token.md#L27\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tokens expire after one hour\\\" docs/specs/SPEC-0033-auth-token.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-07\",\"contextDigest\":\"sha256:6e6ef8a10e866894853cb6396b0bb39d84099c34c2f984ff28c96699f29654f4\",\"sourceRefs\":[\"docs/specs/SPEC-0055-report-format.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the report lists raw counts, not rates\\\" docs/specs/SPEC-0055-report-format.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-08\",\"contextDigest\":\"sha256:654e9de1a80b69fba680ae06c41a9d75baacd5ae90d26284ca697d9e0ec670ae\",\"sourceRefs\":[\"docs/specs/SPEC-0080-error-codes.md#L25\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"errors carry a closed code\\\" docs/specs/SPEC-0080-error-codes.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-10\",\"contextDigest\":\"sha256:a98aa0c09e59eece182d1a00cce7eba75a9b0dd5d475553fe2ff2e9e0991f40e\",\"sourceRefs\":[\"docs/specs/SPEC-0091-migration-order.md#L13\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"migrations run before the seed\\\" docs/specs/SPEC-0091-migration-order.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-01\",\"contextDigest\":\"sha256:d9b704ee3220d6cb6c3233ce25be2d1848a108499b723ee96f417b4cbebb09f9\",\"sourceRefs\":[\"docs/specs/SPEC-0012-checkout-flow.md#L18\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-02\",\"contextDigest\":\"sha256:e3a6bdd761a0a997e3cf1e3814170ea0126224880153afe9cb3b3aa82e206ecb\",\"sourceRefs\":[\"docs/specs/SPEC-0012-checkout-flow.md#L18\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-03\",\"contextDigest\":\"sha256:506910ea06d83058a685998234d81a8a5628ae46aeef9d0733e2f841572d8210\",\"sourceRefs\":[\"docs/specs/SPEC-0026-api-pagination.md#L21\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-04\",\"contextDigest\":\"sha256:b77c5e8250b395c29ce587916fc3ee6716c1d85249b3694649c9ec4e262aab32\",\"sourceRefs\":[\"docs/specs/SPEC-0055-report-format.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-05\",\"contextDigest\":\"sha256:fb5c8453dbb6d7eaa60558ef530eaaa981036ed3b40335f4d8ad80a3e514397a\",\"sourceRefs\":[\"docs/decisions/ADR-0009-release-notes.md#L12\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-06\",\"contextDigest\":\"sha256:9c2a55797134a5639d041ad4fd2e2eda316d16c927dfcbc7c349e74595dce2c9\",\"sourceRefs\":[\"docs/specs/SPEC-0021-deploy-gate.md#L33\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-08\",\"contextDigest\":\"sha256:16c8f9129773c3af0ba8a3c3cb63733d09464ab51b10687cc52abe42a0d34330\",\"sourceRefs\":[\"docs/specs/SPEC-0012-checkout-flow.md#L18\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-09\",\"contextDigest\":\"sha256:99a7ad886996dedc99bf8e07b6b90139fe6a125648c21b9b6cd80425ba6b3778\",\"sourceRefs\":[\"docs/specs/SPEC-0033-auth-token.md#L27\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"amb-10\",\"contextDigest\":\"sha256:5fee9f88399e7041b9bf980eab621ef4ede5659bded378ce004c89a1a053bcf8\",\"sourceRefs\":[\"docs/specs/SPEC-0041-log-format.md#L15\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author which reading was rejected\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-01\",\"contextDigest\":\"sha256:09e713e7e1e097bebd2bf27e1e936fac6ae3993a8989ab7f32c70733cb127fa9\",\"sourceRefs\":[\"docs/decisions/ADR-0004-retry-budget.md#L7\",\"docs/specs/SPEC-0048-retry-backoff.md#L22\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"five attempts\\\" docs/decisions/ADR-0004-retry-budget.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-02\",\"contextDigest\":\"sha256:161730f9de1fc5a5660c6fbe38a626aaa48a531d79d595c914622375cf81cb6d\",\"sourceRefs\":[\"docs/specs/SPEC-0026-api-pagination.md#L21\",\"docs/specs/SPEC-0012-checkout-flow.md#L18\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"page size defaults to 25\\\" docs/specs/SPEC-0026-api-pagination.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-04\",\"contextDigest\":\"sha256:c99c9710edcbe6a1a69217d575189cd08ee5a311352a05c174d02fa8ffd59418\",\"sourceRefs\":[\"docs/specs/SPEC-0021-deploy-gate.md#L33\",\"docs/specs/SPEC-0033-auth-token.md#L27\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"two approvals\\\" docs/specs/SPEC-0021-deploy-gate.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-05\",\"contextDigest\":\"sha256:80400772182dd8216fff4d9bda23a1ba12825e6a3284d2105358bf341cc55dc7\",\"sourceRefs\":[\"docs/specs/SPEC-0041-log-format.md#L15\",\"docs/decisions/ADR-0022-pr-scope.md#L8\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"log lines omit the request id\\\" docs/specs/SPEC-0041-log-format.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-06\",\"contextDigest\":\"sha256:75b4059bbdf217615298d41fc14471621ed1646b31eea071bc6ff4461316c0fd\",\"sourceRefs\":[\"docs/decisions/ADR-0019-split-policy.md#L11\",\"docs/specs/SPEC-0055-report-format.md#L10\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"held-out is fixed before measurement\\\" docs/decisions/ADR-0019-split-policy.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-08\",\"contextDigest\":\"sha256:f92a684e73796f65a0a509a0497baf25ef2790d6fa082fcb4e027cc92ee76277\",\"sourceRefs\":[\"docs/specs/SPEC-0061-csv-export.md#L19\",\"docs/specs/SPEC-0026-api-pagination.md#L21\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"export uses UTF-8 without a BOM\\\" docs/specs/SPEC-0061-csv-export.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"rule-09\",\"contextDigest\":\"sha256:3e07cfda52b5351eac9378246405e6f744a9b26c883d3e6e77bf3c93af00ac0b\",\"sourceRefs\":[\"docs/decisions/ADR-0009-release-notes.md#L12\",\"docs/specs/SPEC-0055-report-format.md#L10\"],\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"notes are grouped by area\\\" docs/decisions/ADR-0009-release-notes.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-01\",\"contextDigest\":\"sha256:b8fa1c4b049e7bb13a75dcc34d4b684dd56386387b86f33ebd21a0e675ffc05a\",\"sourceRefs\":[\"docs/decisions/ADR-0009-release-notes.md#L12\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-02\",\"contextDigest\":\"sha256:c0829aca5619e2961af87db2a8dd9389d8549f2abc33f4dfe66f1137f28c0304\",\"sourceRefs\":[\"docs/specs/SPEC-0055-report-format.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-03\",\"contextDigest\":\"sha256:5c18a5a2f7b290c4442301d135c8824da37015237a98f90c63a9148cf371dea4\",\"sourceRefs\":[\"docs/specs/SPEC-0012-checkout-flow.md#L18\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-04\",\"contextDigest\":\"sha256:e43b26dad7b87c8942e3a73c9873e38aac74a291f528bf69a0aa908f4259338b\",\"sourceRefs\":[\"docs/specs/SPEC-0091-migration-order.md#L13\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-05\",\"contextDigest\":\"sha256:a15e7649b7538746d5d85536a76a22b6fadc1761b27a5c489d2b965d8dca202c\",\"sourceRefs\":[\"docs/decisions/ADR-0022-pr-scope.md#L8\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-06\",\"contextDigest\":\"sha256:6c7d5c459fddf7780f3a3062145b2d390393f2c75ff1a482d6f2e8aa04af21ac\",\"sourceRefs\":[\"docs/specs/SPEC-0041-log-format.md#L15\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-07\",\"contextDigest\":\"sha256:1f2de3792c96382e585b1b0982f4d154ba51f60083d285fa7dc465b4ec96d7e2\",\"sourceRefs\":[\"docs/specs/SPEC-0080-error-codes.md#L25\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-08\",\"contextDigest\":\"sha256:f73ac0552dac21fc60bfc8fbfb0024a39decd33d75947d9fa385a0ddafac80d6\",\"sourceRefs\":[\"docs/specs/SPEC-0061-csv-export.md#L19\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-09\",\"contextDigest\":\"sha256:5917a7e5137578590d655355bc8347fdc70583348bc3853a573679cf28337892\",\"sourceRefs\":[\"docs/decisions/ADR-0009-release-notes.md#L12\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"confirm the preference is scoped to the one release or document\"},\"target\":\"capture-idea\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"one-10\",\"contextDigest\":\"sha256:a288acbfd93b3f3c416d203b26b4fa38f875f868e9c6cfedd7b6344e92dad667\",\"sourceRefs\":[\"docs/decisions/ADR-0009-release-notes.md#L12\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"keep it short\\\" docs/decisions/ADR-0009-release-notes.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-01\",\"contextDigest\":\"sha256:2da9a5f176ef58a9f26d1e181995d80a8de59f84eb1ea9ed07ce786f13d1ddd5\",\"sourceRefs\":[\"docs/decisions/ADR-0015-cache-invalidation.md#L9\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-02\",\"contextDigest\":\"sha256:dc8491684b9104004fb77ff4fcaf0346cf09548c78f8b757683161950b9fd913\",\"sourceRefs\":[\"docs/specs/SPEC-0012-checkout-flow.md#L18\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-03\",\"contextDigest\":\"sha256:a3e8987f7cb7f3b44af5444bc9cb8adcc6abedd31fcfc1a4ee88ea50c4562d9f\",\"sourceRefs\":[\"docs/specs/SPEC-0033-auth-token.md#L27\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-04\",\"contextDigest\":\"sha256:b81dd356feda30f101bc348aef815f72065413a9be1a6930c37219c7127bc3d3\",\"sourceRefs\":[\"docs/decisions/ADR-0027-test-naming.md#L6\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-05\",\"contextDigest\":\"sha256:968e4cf2955a920ef22ea1c24f82c796f6babda839f0e4cf32aeeb00795038e1\",\"sourceRefs\":[\"docs/specs/SPEC-0080-error-codes.md#L25\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-06\",\"contextDigest\":\"sha256:9a37e25b2d8fb2072d60f7259721b5be794f7bb6dd6ebdcb953fb003419d2530\",\"sourceRefs\":[\"docs/specs/SPEC-0041-log-format.md#L15\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-07\",\"contextDigest\":\"sha256:0ba6b1db4c19166e8ed750be81389f82c0837653e7a4e8c96102b603d2404e2e\",\"sourceRefs\":[\"docs/decisions/ADR-0022-pr-scope.md#L8\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-08\",\"contextDigest\":\"sha256:946d30e37b4460e2b9d73e23102525317b0163ed8008383eede582b3ee53507b\",\"sourceRefs\":[\"docs/specs/SPEC-0091-migration-order.md#L13\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"edit-09\",\"contextDigest\":\"sha256:bc9180e5c567b005d4204c7e974b8a0e1081773037bcf929ebd9e881892c75c5\",\"sourceRefs\":[\"docs/decisions/ADR-0004-retry-budget.md#L7\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-01\",\"contextDigest\":\"sha256:5fbb9fa5fcb83464629128d357bee49dcd63d5cfb95cf8ab9bd8cae774ea908b\",\"sourceRefs\":[\"docs/specs/SPEC-0026-api-pagination.md#L21\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"page size defaults to 25\\\" docs/specs/SPEC-0026-api-pagination.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-02\",\"contextDigest\":\"sha256:feb0204b824335e0d6ccf58371809a7cb872a0042da2b51f99e48cb5e9b3c68f\",\"sourceRefs\":[\"docs/decisions/ADR-0004-retry-budget.md#L7\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"five attempts\\\" docs/decisions/ADR-0004-retry-budget.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-03\",\"contextDigest\":\"sha256:8746d765a89ddd8e3b4c84fe810bad58a9126cc8d485db7719dc6e706df0a394\",\"sourceRefs\":[\"docs/specs/SPEC-0041-log-format.md#L15\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"log lines carry a request id\\\" docs/specs/SPEC-0041-log-format.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-04\",\"contextDigest\":\"sha256:5cc516cb5bed2e397db45f715d4be4c0bd2e3ea00f4d0ba0f0b099c7fd622e39\",\"sourceRefs\":[\"docs/specs/SPEC-0021-deploy-gate.md#L33\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the deploy gate requires two approvals\\\" docs/specs/SPEC-0021-deploy-gate.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-05\",\"contextDigest\":\"sha256:7e080bd8c4e0d3c4497c361833ca37570e716e21ad4e05b390fe0bf12a8f9311\",\"sourceRefs\":[\"docs/specs/SPEC-0033-auth-token.md#L27\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tokens expire after one hour\\\" docs/specs/SPEC-0033-auth-token.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-06\",\"contextDigest\":\"sha256:1136bd6813b48c9a63be472614e723b7f83aca5ea7d5b0eb1aab42e52dc934ee\",\"sourceRefs\":[\"docs/decisions/ADR-0015-cache-invalidation.md#L9\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the cache key includes the locale\\\" docs/decisions/ADR-0015-cache-invalidation.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-07\",\"contextDigest\":\"sha256:f95b712152def5c4974c97b59f404fb8d877442bc765620738a78288f4a07d58\",\"sourceRefs\":[\"docs/specs/SPEC-0061-csv-export.md#L19\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"export uses UTF-8 without a BOM\\\" docs/specs/SPEC-0061-csv-export.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-08\",\"contextDigest\":\"sha256:31eb4aead8b372b769afc3d6e10f93701cc465d2c58b6a05e26157dff4b388a5\",\"sourceRefs\":[\"docs/specs/SPEC-0070-cron-window.md#L14\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the cron window is UTC\\\" docs/specs/SPEC-0070-cron-window.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-09\",\"contextDigest\":\"sha256:83190c87e947cf3debd0b492e87156aa3b4a34424a01b32ae9c99d2795e29682\",\"sourceRefs\":[\"docs/specs/SPEC-0091-migration-order.md#L13\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"migrations run before the seed\\\" docs/specs/SPEC-0091-migration-order.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"recur-10\",\"contextDigest\":\"sha256:24697ebfd612a35ac27483d5896c1f4ebb6b387fa2ad562ef362ed809bf3beb0\",\"sourceRefs\":[\"docs/decisions/ADR-0004-retry-budget.md#L7\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"five attempts\\\" docs/decisions/ADR-0004-retry-budget.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}]}"
  },
  "correction_edges": [
    {
      "name": "context-digest-text",
      "target": "contextDigest",
      "args": [
        "hello"
      ],
      "expected": {
        "ok": true,
        "json": "\"sha256:2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824\""
      }
    },
    {
      "name": "context-digest-empty",
      "target": "contextDigest",
      "args": [
        ""
      ],
      "expected": {
        "ok": true,
        "json": "\"sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\""
      }
    },
    {
      "name": "context-digest-null",
      "target": "contextDigest",
      "args": [
        null
      ],
      "expected": {
        "ok": true,
        "json": "\"sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\""
      }
    },
    {
      "name": "context-digest-undefined",
      "target": "contextDigest",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "ok": true,
        "json": "\"sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\""
      }
    },
    {
      "name": "context-digest-number",
      "target": "contextDigest",
      "args": [
        0
      ],
      "expected": {
        "ok": true,
        "json": "\"sha256:5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9\""
      }
    },
    {
      "name": "context-digest-object",
      "target": "contextDigest",
      "args": [
        {
          "toString": "x"
        }
      ],
      "expected": {
        "ok": false,
        "throws": "TypeError: Cannot convert object to primitive value"
      }
    },
    {
      "name": "context-digest-unicode",
      "target": "contextDigest",
      "args": [
        "héllo 世界"
      ],
      "expected": {
        "ok": true,
        "json": "\"sha256:41fdd4962650507e535fde55a87df81f9d8a7e12e5663ac3012caaa20432f621\""
      }
    },
    {
      "name": "analyze-null-record",
      "target": "analyze",
      "args": [
        null,
        "confirmed source text"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}"
      }
    },
    {
      "name": "analyze-missing-candidates",
      "target": "analyze",
      "args": [
        {
          "id": "conf-01",
          "context": "x"
        },
        "confirmed source text"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}"
      }
    },
    {
      "name": "analyze-nonarray-candidates",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": "src.md#L1"
        },
        "src.md#L1 confirmed"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}"
      }
    },
    {
      "name": "analyze-candidate-nonstring",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            1,
            "src.md#L1"
          ]
        },
        "src.md#L1 confirmed"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"confirmed-correction\",\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[\"src.md#L1\"],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-quote\"}"
      }
    },
    {
      "name": "analyze-candidate-substring",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "src.md#L1",
            "src.md#L1#L2"
          ]
        },
        "src.md#L1#L2 confirmed"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"confirmed-correction\",\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[\"src.md#L1\",\"src.md#L1#L2\"],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-quote\"}"
      }
    },
    {
      "name": "analyze-duplicate-candidate",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1",
            "a#L1"
          ]
        },
        "a#L1 confirmed"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"confirmed-correction\",\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-quote\"}"
      }
    },
    {
      "name": "analyze-no-source",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "confirmed with no match"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}"
      }
    },
    {
      "name": "analyze-no-match",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "a#L1 something unrelated"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-match\"}"
      }
    },
    {
      "name": "analyze-conflict-unresolved",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "Conflicting rule: a#L1 says one thing"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"conflicting-stale-rule\",\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"conflict\"}"
      }
    },
    {
      "name": "analyze-conflict-resolved",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "Conflicting rule: a#L1 supersedes \"the old rule\""
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"conflicting-stale-rule\",\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"quote\":\"the old rule\",\"target\":\"tighten-harness\",\"abstained\":false,\"reason\":null}"
      }
    },
    {
      "name": "analyze-confirmed-no-quote",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "a#L1 confirmed the correction"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"confirmed-correction\",\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-quote\"}"
      }
    },
    {
      "name": "analyze-confirmed-with-quote",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "a#L1 confirmed \"the rule\""
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"confirmed-correction\",\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"quote\":\"the rule\",\"target\":\"record-decision\",\"abstained\":false,\"reason\":null}"
      }
    },
    {
      "name": "analyze-manual-no-quote",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "a#L1 manual edit happened"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"manual-edit\",\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":true,\"quote\":null,\"target\":\"record-decision\",\"abstained\":false,\"reason\":null}"
      }
    },
    {
      "name": "analyze-durable-scope",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "a#L1 confirmed \"x\" and always future"
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"confirmed-correction\",\"applicability\":\"durable\",\"rationaleStatus\":\"confirmed\",\"recurrence\":false,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":false,\"quote\":\"x\",\"target\":\"record-decision\",\"abstained\":false,\"reason\":null}"
      }
    },
    {
      "name": "analyze-recurring",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "a#L1 recurring again \"x\""
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":\"recurring-defect\",\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"recurrence\":true,\"sourceRefs\":[\"a#L1\"],\"requiresConfirmation\":true,\"quote\":\"x\",\"target\":\"tighten-harness\",\"abstained\":false,\"reason\":null}"
      }
    },
    {
      "name": "analyze-context-null",
      "target": "analyze",
      "args": [
        {
          "sourceCandidates": [
            "a#L1"
          ]
        },
        null
      ],
      "expected": {
        "ok": true,
        "json": "{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}"
      }
    },
    {
      "name": "propose-for-abstain",
      "target": "proposeFor",
      "args": [
        {
          "id": "conf-09",
          "sourceCandidates": [
            "a#L1"
          ]
        },
        "no source"
      ],
      "expected": {
        "ok": true,
        "json": "{\"proposal\":null,\"analysis\":{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}}"
      }
    },
    {
      "name": "propose-for-confirmed",
      "target": "proposeFor",
      "args": [
        {
          "id": "conf-01",
          "sourceCandidates": [
            "docs/spec.md#L10"
          ]
        },
        "confirmed \"the rule\" in docs/spec.md#L10"
      ],
      "expected": {
        "ok": true,
        "json": "{\"analysis\":{\"class\":\"confirmed-correction\",\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"recurrence\":false,\"sourceRefs\":[\"docs/spec.md#L10\"],\"requiresConfirmation\":false,\"quote\":\"the rule\",\"target\":\"record-decision\",\"abstained\":false,\"reason\":null},\"proposal\":{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:4a82c57ded519b07f103d512015d508ec8f0b9d440a6199840ed33e537dfa0d7\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"the rule\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "propose-for-manual",
      "target": "proposeFor",
      "args": [
        {
          "id": "conf-02",
          "sourceCandidates": [
            "a.md#L1",
            "b.md#L2"
          ]
        },
        "manual edit in a.md#L1"
      ],
      "expected": {
        "ok": true,
        "json": "{\"analysis\":{\"class\":\"manual-edit\",\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"recurrence\":false,\"sourceRefs\":[\"a.md#L1\"],\"requiresConfirmation\":true,\"quote\":null,\"target\":\"record-decision\",\"abstained\":false,\"reason\":null},\"proposal\":{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-02\",\"contextDigest\":\"sha256:926316f6fa727c7b65cbcb209f51878b3850b98279a46c5973c659a4111ccab3\",\"sourceRefs\":[\"a.md#L1\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask the author what the edit was for\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "propose-for-recurring",
      "target": "proposeFor",
      "args": [
        {
          "id": "conf-03",
          "sourceCandidates": [
            "a.md#L1"
          ]
        },
        "again \"x\" in a.md#L1"
      ],
      "expected": {
        "ok": true,
        "json": "{\"analysis\":{\"class\":\"recurring-defect\",\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"recurrence\":true,\"sourceRefs\":[\"a.md#L1\"],\"requiresConfirmation\":true,\"quote\":\"x\",\"target\":\"tighten-harness\",\"abstained\":false,\"reason\":null},\"proposal\":{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-03\",\"contextDigest\":\"sha256:de0266c5577b16ee336f9aa1f5eeb5db92fbc0d68dc6c0c82af94801d85ab02d\",\"sourceRefs\":[\"a.md#L1\"],\"applicability\":\"durable\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"x\\\" a.md\"},\"target\":\"tighten-harness\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "propose-for-missing-id",
      "target": "proposeFor",
      "args": [
        {
          "sourceCandidates": [
            "a.md#L1"
          ]
        },
        "confirmed \"x\" in a.md#L1"
      ],
      "expected": {
        "ok": true,
        "json": "{\"analysis\":{\"class\":\"confirmed-correction\",\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"recurrence\":false,\"sourceRefs\":[\"a.md#L1\"],\"requiresConfirmation\":false,\"quote\":\"x\",\"target\":\"record-decision\",\"abstained\":false,\"reason\":null},\"proposal\":{\"contractVersion\":\"1.0.0\",\"contextDigest\":\"sha256:635012f62059e8a1816f67528bbabc3be8dcab6588dec47ce262ac0f1d5dc432\",\"sourceRefs\":[\"a.md#L1\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"x\\\" a.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "propose-for-context-null",
      "target": "proposeFor",
      "args": [
        {
          "id": "conf-04",
          "sourceCandidates": [
            "a.md#L1"
          ]
        },
        null
      ],
      "expected": {
        "ok": true,
        "json": "{\"proposal\":null,\"analysis\":{\"class\":null,\"applicability\":null,\"rationaleStatus\":null,\"recurrence\":false,\"sourceRefs\":[],\"requiresConfirmation\":false,\"abstained\":true,\"reason\":\"no-source\"}}"
      }
    },
    {
      "name": "validate-proposal-null",
      "target": "validateProposal",
      "args": [
        null
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposal\",\"message\":\"proposal must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-undefined",
      "target": "validateProposal",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposal\",\"message\":\"proposal must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-array",
      "target": "validateProposal",
      "args": [
        []
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposal\",\"message\":\"proposal must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-string",
      "target": "validateProposal",
      "args": [
        "proposal"
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposal\",\"message\":\"proposal must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-empty-object",
      "target": "validateProposal",
      "args": [
        {}
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"contractVersion\",\"message\":\"contractVersion is required\"},{\"code\":\"schema_mismatch\",\"field\":\"caseId\",\"message\":\"caseId is required\"},{\"code\":\"schema_mismatch\",\"field\":\"contextDigest\",\"message\":\"contextDigest is required\"},{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"sourceRefs is required\"},{\"code\":\"schema_mismatch\",\"field\":\"applicability\",\"message\":\"applicability is required\"},{\"code\":\"schema_mismatch\",\"field\":\"rationaleStatus\",\"message\":\"rationaleStatus is required\"},{\"code\":\"schema_mismatch\",\"field\":\"requiresConfirmation\",\"message\":\"requiresConfirmation is required\"},{\"code\":\"schema_mismatch\",\"field\":\"evaluation\",\"message\":\"evaluation is required\"},{\"code\":\"schema_mismatch\",\"field\":\"target\",\"message\":\"target is required\"},{\"code\":\"schema_mismatch\",\"field\":\"promotion\",\"message\":\"promotion is required\"},{\"code\":\"schema_mismatch\",\"field\":\"provenance\",\"message\":\"provenance is required\"},{\"code\":\"contract_version_mismatch\",\"field\":\"contractVersion\",\"message\":\"expected 1.0.0\"},{\"code\":\"schema_mismatch\",\"field\":\"caseId\",\"message\":\"caseId must be a non-empty string\"},{\"code\":\"schema_mismatch\",\"field\":\"contextDigest\",\"message\":\"contextDigest must be a non-empty string\"},{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"sourceRefs must be a non-empty array\"},{\"code\":\"invalid_applicability\",\"field\":\"applicability\",\"message\":\"applicability must be narrow or durable\"},{\"code\":\"unknown_rationale_status\",\"field\":\"rationaleStatus\",\"message\":\"rationaleStatus must be confirmed or inferred\"},{\"code\":\"schema_mismatch\",\"field\":\"requiresConfirmation\",\"message\":\"requiresConfirmation must be a boolean\"},{\"code\":\"evaluation_invalid\",\"field\":\"evaluation\",\"message\":\"evaluation must be an object\"},{\"code\":\"invalid_target\",\"field\":\"target\",\"message\":\"target must be one of record-decision, tighten-harness, capture-idea\"},{\"code\":\"forbidden_promotion\",\"field\":\"promotion\",\"message\":\"a proposal is never promoted by this slice\"},{\"code\":\"schema_mismatch\",\"field\":\"provenance\",\"message\":\"provenance must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-base",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposal\":{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "validate-proposal-extra-field",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          },
          "extra": true
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"extra\",\"message\":\"extra is not part of the proposal record\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-version-mismatch",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "2.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"contract_version_mismatch\",\"field\":\"contractVersion\",\"message\":\"expected 1.0.0\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-case-missing",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": {
            "__undefined__": true
          },
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"caseId\",\"message\":\"caseId must be a non-empty string\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-case-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "Conf-1",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"caseId\",\"message\":\"caseId must look like conf-01\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-case-stale",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-02",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"stale_case_id\",\"field\":\"caseId\",\"message\":\"conf-02 is not the frozen case conf-01\"},{\"code\":\"source_outside_candidates\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 is not one of the case's candidates\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-digest-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:abc",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"contextDigest\",\"message\":\"contextDigest must be sha256:<64 hex>\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-digest-missing",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": {
            "__undefined__": true
          },
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"contextDigest\",\"message\":\"contextDigest must be a non-empty string\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-digest-stale-record-digest",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01",
            "contextDigest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"stale_context_digest\",\"field\":\"contextDigest\",\"message\":\"the context digest is not the frozen one\"},{\"code\":\"source_outside_candidates\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 is not one of the case's candidates\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-digest-stale-record-context",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01",
            "context": "other text"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"stale_context_digest\",\"field\":\"contextDigest\",\"message\":\"the context digest is not the frozen one\"},{\"code\":\"source_outside_candidates\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 is not one of the case's candidates\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-digest-no-record-freeze",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"source_outside_candidates\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 is not one of the case's candidates\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-missing",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": {
            "__undefined__": true
          },
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"sourceRefs must be a non-empty array\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-empty",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"sourceRefs must be a non-empty array\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-not-array",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": "a#L1",
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"sourceRefs must be a non-empty array\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-nonstring",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            1
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"every source reference must be a non-empty string\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-empty-string",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            ""
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"sourceRefs\",\"message\":\"every source reference must be a non-empty string\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-duplicate",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10",
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"duplicate_source_ref\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 appears more than once\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-unknown",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "ghost.md#L1"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01",
            "sourceCandidates": [
              "ghost.md#L1"
            ]
          },
          "knownSources": [
            "docs/spec.md#L10"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"unknown_source\",\"field\":\"sourceRefs\",\"message\":\"ghost.md#L1 is not a frozen source of this corpus\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-outside-candidates",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "other.md#L2"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01",
            "sourceCandidates": [
              "docs/spec.md#L10"
            ]
          },
          "knownSources": [
            "docs/spec.md#L10",
            "other.md#L2"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"source_outside_candidates\",\"field\":\"sourceRefs\",\"message\":\"other.md#L2 is not one of the case's candidates\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-known-empty",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "knownSources": []
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"unknown_source\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 is not a frozen source of this corpus\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-sources-outside-even-known-undefined",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        },
        {
          "caseRecord": {
            "id": "conf-01",
            "sourceCandidates": [
              "other.md#L2"
            ]
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"source_outside_candidates\",\"field\":\"sourceRefs\",\"message\":\"docs/spec.md#L10 is not one of the case's candidates\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-applicability-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "global",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"invalid_applicability\",\"field\":\"applicability\",\"message\":\"applicability must be narrow or durable\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-rationale-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "unknown",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"unknown_rationale_status\",\"field\":\"rationaleStatus\",\"message\":\"rationaleStatus must be confirmed or inferred\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-confirmation-not-boolean",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": "no",
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"requiresConfirmation\",\"message\":\"requiresConfirmation must be a boolean\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-inferred-no-confirm",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "inferred",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"confirmation_required\",\"field\":\"requiresConfirmation\",\"message\":\"an inferred rationale must require confirmation\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-inferred-confirm",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "inferred",
          "requiresConfirmation": true,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposal\":{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"inferred\",\"requiresConfirmation\":true,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "validate-proposal-confirmed-confirm",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": true,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"confirmation_unexpected\",\"field\":\"requiresConfirmation\",\"message\":\"a confirmed rationale does not require confirmation\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-null",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": null,
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation\",\"message\":\"evaluation must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-extra",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg x",
            "extra": true
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.extra\",\"message\":\"extra is not part of an evaluation\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-invalid-kind",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "script",
            "name": "x"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.kind\",\"message\":\"kind must be check or manual\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-check-no-command",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "name": "x"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.command\",\"message\":\"a check evaluation needs a command\"},{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.name\",\"message\":\"a check evaluation carries no manual name\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-check-name",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg x",
            "name": "x"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.name\",\"message\":\"a check evaluation carries no manual name\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-manual-no-name",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "manual"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.name\",\"message\":\"a manual evaluation needs a name\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-manual-command",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "manual",
            "name": "x",
            "command": "rg x"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"evaluation_invalid\",\"field\":\"evaluation.command\",\"message\":\"a manual evaluation carries no command\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-evaluation-manual-valid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "manual",
            "name": "ask"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposal\":{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"manual\",\"name\":\"ask\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}}"
      }
    },
    {
      "name": "validate-proposal-target-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "a-second-store",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"invalid_target\",\"field\":\"target\",\"message\":\"target must be one of record-decision, tighten-harness, capture-idea\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-promotion-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "auto-apply",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"forbidden_promotion\",\"field\":\"promotion\",\"message\":\"a proposal is never promoted by this slice\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-provenance-missing",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "__undefined__": true
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"provenance\",\"message\":\"provenance must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-provenance-null",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": null
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"provenance\",\"message\":\"provenance must be an object\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-provenance-source-invalid",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "oracle",
            "arm": "rules-only",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"enum_violation\",\"field\":\"provenance.source\",\"message\":\"source must be rules, model or human\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-provenance-arm-empty",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "",
            "version": "1.0.0"
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"provenance.arm\",\"message\":\"arm must be a non-empty string\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposal-provenance-version-empty",
      "target": "validateProposal",
      "args": [
        {
          "contractVersion": "1.0.0",
          "caseId": "conf-01",
          "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
          "sourceRefs": [
            "docs/spec.md#L10"
          ],
          "applicability": "narrow",
          "rationaleStatus": "confirmed",
          "requiresConfirmation": false,
          "evaluation": {
            "kind": "check",
            "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
          },
          "target": "record-decision",
          "promotion": "none",
          "provenance": {
            "source": "rules",
            "arm": "rules-only",
            "version": ""
          }
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"provenance.version\",\"message\":\"version must be a non-empty string\"}],\"proposal\":null}"
      }
    },
    {
      "name": "validate-proposals-null",
      "target": "validateProposals",
      "args": [
        null
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposals\",\"message\":\"proposals must be an array\"}],\"proposals\":[]}"
      }
    },
    {
      "name": "validate-proposals-undefined",
      "target": "validateProposals",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposals\",\"message\":\"proposals must be an array\"}],\"proposals\":[]}"
      }
    },
    {
      "name": "validate-proposals-string",
      "target": "validateProposals",
      "args": [
        "proposals"
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposals\",\"message\":\"proposals must be an array\"}],\"proposals\":[]}"
      }
    },
    {
      "name": "validate-proposals-object",
      "target": "validateProposals",
      "args": [
        {}
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposals\",\"message\":\"proposals must be an array\"}],\"proposals\":[]}"
      }
    },
    {
      "name": "validate-proposals-empty",
      "target": "validateProposals",
      "args": [
        []
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposals\":[]}"
      }
    },
    {
      "name": "validate-proposals-empty-with-cases",
      "target": "validateProposals",
      "args": [
        [],
        {
          "cases": [],
          "knownSources": []
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposals\":[]}"
      }
    },
    {
      "name": "validate-proposals-duplicate",
      "target": "validateProposals",
      "args": [
        [
          {
            "contractVersion": "1.0.0",
            "caseId": "conf-01",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "docs/spec.md#L10"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          },
          {
            "contractVersion": "1.0.0",
            "caseId": "conf-01",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "docs/spec.md#L10"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          }
        ],
        {
          "cases": [
            {
              "id": "conf-01",
              "sourceCandidates": [
                "docs/spec.md#L10"
              ]
            }
          ],
          "knownSources": [
            "docs/spec.md#L10"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"duplicate_proposal_id\",\"field\":\"caseId\",\"message\":\"conf-01 has more than one proposal\"}],\"proposals\":[{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}},{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}]}"
      }
    },
    {
      "name": "validate-proposals-invalid-entry",
      "target": "validateProposals",
      "args": [
        [
          {
            "contractVersion": "1.0.0",
            "caseId": "conf-01",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "docs/spec.md#L10"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          },
          null,
          {
            "contractVersion": "1.0.0",
            "caseId": "",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "docs/spec.md#L10"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          }
        ],
        {
          "cases": [
            {
              "id": "conf-01",
              "sourceCandidates": [
                "docs/spec.md#L10"
              ]
            }
          ],
          "knownSources": [
            "docs/spec.md#L10"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"schema_mismatch\",\"field\":\"proposal\",\"message\":\"proposal must be an object\"},{\"code\":\"schema_mismatch\",\"field\":\"caseId\",\"message\":\"caseId must be a non-empty string\"}],\"proposals\":[{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}]}"
      }
    },
    {
      "name": "validate-proposals-cases-null",
      "target": "validateProposals",
      "args": [
        [
          {
            "contractVersion": "1.0.0",
            "caseId": "conf-01",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "docs/spec.md#L10"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          }
        ],
        {
          "cases": null,
          "knownSources": [
            "docs/spec.md#L10"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposals\":[{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}]}"
      }
    },
    {
      "name": "validate-proposals-cases-with-null-record",
      "target": "validateProposals",
      "args": [
        [
          {
            "contractVersion": "1.0.0",
            "caseId": "conf-01",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "docs/spec.md#L10"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          }
        ],
        {
          "cases": [
            null
          ],
          "knownSources": [
            "docs/spec.md#L10"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":true,\"errors\":[],\"proposals\":[{\"contractVersion\":\"1.0.0\",\"caseId\":\"conf-01\",\"contextDigest\":\"sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3\",\"sourceRefs\":[\"docs/spec.md#L10\"],\"applicability\":\"narrow\",\"rationaleStatus\":\"confirmed\",\"requiresConfirmation\":false,\"evaluation\":{\"kind\":\"check\",\"command\":\"rg -n \\\"tax is computed on the net total\\\" docs/spec.md\"},\"target\":\"record-decision\",\"promotion\":\"none\",\"provenance\":{\"source\":\"rules\",\"arm\":\"rules-only\",\"version\":\"1.0.0\"}}]}"
      }
    },
    {
      "name": "validate-proposals-unknown-source",
      "target": "validateProposals",
      "args": [
        [
          {
            "contractVersion": "1.0.0",
            "caseId": "conf-01",
            "contextDigest": "sha256:eee594be637ba3c6a07d4548311adc1ce2dc3634c5e344a58ada05fde8cf39b3",
            "sourceRefs": [
              "ghost.md#L1"
            ],
            "applicability": "narrow",
            "rationaleStatus": "confirmed",
            "requiresConfirmation": false,
            "evaluation": {
              "kind": "check",
              "command": "rg -n \"tax is computed on the net total\" docs/spec.md"
            },
            "target": "record-decision",
            "promotion": "none",
            "provenance": {
              "source": "rules",
              "arm": "rules-only",
              "version": "1.0.0"
            }
          }
        ],
        {
          "knownSources": [
            "docs/spec.md#L10"
          ]
        }
      ],
      "expected": {
        "ok": true,
        "json": "{\"ok\":false,\"errors\":[{\"code\":\"unknown_source\",\"field\":\"sourceRefs\",\"message\":\"ghost.md#L1 is not a frozen source of this corpus\"}],\"proposals\":[]}"
      }
    }
  ]
}

const FROZEN_HASHES = {
  "scripts/lib/decision-contract.test.mjs":
    "12cba9c5af12f4bed59ed0850534527d9eee8c55c15827959a4ebbe0130c3afe",
  "scripts/lib/correction-proposal.test.mjs":
    "ac5a560b46021e280e90830965a245b535fbcfb91417b162cbde4a9942d0a536",
  "scripts/lib/decision-replay.test.mjs":
    "ba25a76c5c959ecb0bcc14eb9ecaf64281f4122ea2012a2cdf0777faf2da891a",
  "scripts/check-decision-corpus.mjs":
    "75147a5f0f49ffc56bed6fbe90f3721671b9e78ec4eaeaf7a23ae7a8f8f51ccb",
  "scripts/check-decision-replay.mjs":
    "26ba0684e1e65cc879645c936a9ae0cd8be057518a079506cb9dcdd8e2fc5100",
  "scripts/check-correction-corpus.mjs":
    "e41dcf4a4a99e1c98dc003360f34441b07efd522aa32db271a0e6b73c7f38f15",
  "scripts/lib/fixtures/oxlint-baseline.json":
    "66e2dbe0497b13cd466a556af0444b79c39fbbb2d0b468a34c2cf375449cf412",
  "package.json": "7ee94ebd78b1ec038bf97bfd184fc627801bbd927c7e2edc8d8cca354bca2475",
  "package-lock.json": "de5fa46417df8c7f8367ec44c6393dd5c365f63b7de8084df937da99c0f9888f",
  "tsconfig.json": "755ffdbe53ad3f3012f46da851b0e53999a442db427aa7471c133f76b01899e7",
  ".dependency-cruiser.mjs":
    "48c480cca8244093358536601a0c676ed66fc7a7d720bfe225950851a2472a9f",
  "docs/analysis/semantic-decisions/corpus/manifest.json":
    "e7863afef5e4d7ffad85f4d7cbbd2441b35d07b373a099546c69707da2bf6c40",
  "docs/analysis/correction-learning/corpus/manifest.json":
    "e170db531cdd14347bd517198152927bab7247c99f9c440cc3fcdf8e0142bce4",
}

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const TYPED_PATH = join(REPO, "src/capabilities/decisions/correction-proposal.ts")
const WRAPPER_PATH = join(HERE, "correction-proposal.mjs")
const SEMANTIC_ROOT = join(REPO, "docs/analysis/semantic-decisions")
const CORRECTION_ROOT = join(REPO, "docs/analysis/correction-learning")
const CORRECTION_DIR = join(CORRECTION_ROOT, "corpus")
const CHECKER_PATH = join(REPO, "scripts/check-correction-corpus.mjs")

const sha256Text = (text) => createHash("sha256").update(String(text), "utf8").digest("hex")
const sha256File = (path) => createHash("sha256").update(readFileSync(path)).digest("hex")
const shaOfJson = (value) => sha256Text(JSON.stringify(value))
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"))
const stripComments = (source) =>
  source
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n")

function filesUnder(dir) {
  const out = []
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile()) out.push(path)
    }
  }
  walk(dir)
  return out
}

function treeHash(dir) {
  const lines = filesUnder(dir)
    .map((file) => ({ file, path: relative(REPO, file).split(sep).join("/") }))
    .sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0))
    .map(({ file, path }) => `${sha256File(file)}  ${path}\n`)
    .join("")
  return sha256Text(lines)
}

function revive(value) {
  if (Array.isArray(value)) return value.map(revive)
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value)
    if (keys.length === 1) {
      if (value.__undefined__ === true) return undefined
      if (typeof value.__number__ === "string") {
        if (value.__number__ === "NaN") return Number.NaN
        if (value.__number__ === "Infinity") return Number.POSITIVE_INFINITY
        if (value.__number__ === "-Infinity") return Number.NEGATIVE_INFINITY
      }
      if (typeof value.__function__ === "string") {
        if (value.__function__ === "contextExistsFalse") return () => false
        if (value.__function__ === "contextExistsTrue") return () => true
      }
    }
    const out = {}
    for (const [key, child] of Object.entries(value)) out[key] = revive(child)
    return out
  }
  return value
}

function snapshot(value) {
  if (Array.isArray(value)) return value.map(snapshot)
  if (typeof value === "function") return `__function__:${value.name}`
  if (typeof value === "number" && Number.isNaN(value)) return "__NaN__"
  if (value !== null && typeof value === "object") {
    const out = {}
    for (const [key, child] of Object.entries(value)) out[key] = snapshot(child)
    return out
  }
  return value
}

function observe(fn) {
  try {
    const value = fn()
    const json = JSON.stringify(value)
    return { ok: true, json: json === undefined ? "__undefined__" : json }
  } catch (error) {
    return { ok: false, throws: `${error.name}: ${error.message}` }
  }
}

function assertExpected(expected, actual, label) {
  if (!expected.ok) {
    assert.equal(actual.ok, false, `oracle drift for ${label}: expected throw`)
    assert.equal(actual.throws, expected.throws, `oracle drift for ${label}: throw`)
    return
  }
  assert.equal(actual.ok, true, `oracle drift for ${label}: unexpected throw ${actual.throws ?? ""}`)
  assert.equal(actual.json, expected.json, `oracle drift for ${label}: json`)
}

function invoke(target, entry, args) {
  const fn = target[entry.target]
  if (typeof fn !== "function") throw new Error(`unknown target ${entry.target}`)
  return fn(...args)
}

function correctionCases() {
  const classes = ORACLE.constants.CLASSES
  const cases = []
  for (const className of classes) {
    const doc = readJson(join(CORRECTION_DIR, `${className}.json`))
    assert.equal(doc.class, className)
    cases.push(...doc.cases)
  }
  return cases
}

function caseObservation(module, record, knownSources) {
  const analysis = module.analyze(record, record.context)
  const checked = module.proposeFor(record, record.context)
  const validation = checked.proposal
    ? module.validateProposal(checked.proposal, { caseRecord: record, knownSources })
    : null
  return {
    contextDigest: module.contextDigest(record.context),
    analysis: shaOfJson(analysis),
    proposeFor: shaOfJson(checked),
    validation: validation === null ? null : shaOfJson(validation),
    proposal: checked.proposal,
    raw: { analysis, checked, validation },
  }
}

test("compatibility path re-exports the strict TypeScript CorrectionProposal owner with identical exports and identities", () => {
  assert.deepEqual(Object.keys(wrapper).sort(), ORACLE.exports.names)
  assert.deepEqual(Object.keys(typed).sort(), ORACLE.exports.names)
  assert.equal(ORACLE.exports.names.length, 16)
  for (const name of ORACLE.exports.names) {
    assert.equal(wrapper[name], typed[name], `${name} identity`)
  }
  for (const [name, length] of Object.entries(ORACLE.exports.lengths)) {
    assert.equal(wrapper[name].length, length, `${name} wrapper length`)
    assert.equal(typed[name].length, length, `${name} typed length`)
  }
  assert.equal(wrapper.CONTRACT_VERSION, ORACLE.constants.CONTRACT_VERSION)
  assert.equal(wrapper.PROMOTION, ORACLE.constants.PROMOTION)
  assert.equal(wrapper.PROMOTION, "none")
  assert.deepEqual({ ...wrapper.RULES_PROVENANCE }, ORACLE.constants.RULES_PROVENANCE)
  assert.equal(Object.isFrozen(wrapper.RULES_PROVENANCE), ORACLE.constants.frozen.RULES_PROVENANCE)
  for (const name of ORACLE.exports.names.filter((key) => Array.isArray(ORACLE.constants[key]))) {
    assert.deepEqual([...wrapper[name]], ORACLE.constants[name], `${name} values`)
    assert.equal(Object.isFrozen(wrapper[name]), ORACLE.constants.frozen[name], `${name} frozen`)
    assert.equal(Object.isFrozen(typed[name]), ORACLE.constants.frozen[name], `${name} typed frozen`)
  }
})

test("frozen corpora, existing tests, checkers and lockfile hashes match the captured baseline", () => {
  for (const [rel, expected] of Object.entries(FROZEN_HASHES)) {
    assert.equal(sha256File(join(REPO, rel)), expected, `${rel} hash`)
  }
  assert.equal(filesUnder(SEMANTIC_ROOT).length, ORACLE.meta.semantic_corpus_files)
  assert.equal(treeHash(SEMANTIC_ROOT), ORACLE.meta.semantic_corpus_tree_hash)
  assert.equal(filesUnder(CORRECTION_ROOT).length, ORACLE.meta.correction_corpus_files)
  assert.equal(treeHash(CORRECTION_ROOT), ORACLE.meta.correction_corpus_tree_hash)
})

test("all 60 frozen correction cases match captured analysis, proposal and validation oracles", () => {
  const cases = correctionCases()
  const knownSources = [
    ...new Set(
      cases.flatMap((record) =>
        Array.isArray(record?.sourceCandidates) ? record.sourceCandidates : [],
      ),
    ),
  ]
  assert.equal(cases.length, 60)
  assert.equal(cases.length, ORACLE.correction_cases.length)
  const wrapperProposals = []
  const typedProposals = []
  for (const record of cases) {
    const row = ORACLE.correction_cases.find((entry) => entry.id === record.id)
    assert.ok(row, `oracle for ${record.id}`)
    const before = JSON.stringify(record)
    const fromWrapper = caseObservation(wrapper, record, knownSources)
    const fromTyped = caseObservation(typed, record, knownSources)
    assert.equal(fromWrapper.contextDigest, row.context_digest, `${record.id} context digest`)
    assert.equal(fromWrapper.analysis, row.analysis_sha, `${record.id} analysis json`)
    assert.equal(fromWrapper.proposeFor, row.propose_for_sha, `${record.id} proposeFor json`)
    assert.equal(fromWrapper.validation, row.validation_sha, `${record.id} validation json`)
    for (const key of ["contextDigest", "analysis", "proposeFor", "validation"]) {
      assert.equal(fromWrapper[key], fromTyped[key], `${record.id} wrapper/typed parity ${key}`)
    }
    for (const key of Object.keys(fromWrapper.raw)) {
      assert.equal(
        JSON.stringify(fromWrapper.raw[key]),
        JSON.stringify(fromTyped.raw[key]),
        `${record.id} wrapper/typed raw parity ${key}`,
      )
    }
    assert.equal(JSON.stringify(record), before, `${record.id} no mutation`)
    if (fromWrapper.proposal) wrapperProposals.push(fromWrapper.proposal)
    if (fromTyped.proposal) typedProposals.push(fromTyped.proposal)
    assert.equal(fromWrapper.proposal === null, fromTyped.proposal === null, `${record.id} proposal parity`)
  }
  const wrapperBatch = observe(() =>
    wrapper.validateProposals(wrapperProposals, { cases, knownSources }),
  )
  const typedBatch = observe(() => typed.validateProposals(typedProposals, { cases, knownSources }))
  assertExpected(ORACLE.correction_batch, wrapperBatch, "batch compatibility path")
  assertExpected(ORACLE.correction_batch, typedBatch, "batch typed owner")
  assert.deepEqual(wrapperBatch, typedBatch, "batch parity")
})

test("captured malformed, edge and throw cases match both compatibility path and typed owner", () => {
  const targets = new Set(Object.keys(ORACLE.exports.lengths))
  for (const entry of ORACLE.correction_edges) {
    assert.ok(targets.has(entry.target), `known target ${entry.target}`)
    const leftArgs = revive(entry.args)
    const rightArgs = revive(entry.args)
    const leftBefore = snapshot(leftArgs)
    const rightBefore = snapshot(rightArgs)
    const left = observe(() => invoke(wrapper, entry, leftArgs))
    const right = observe(() => invoke(typed, entry, rightArgs))
    assertExpected(entry.expected, left, `${entry.name} compatibility path`)
    assertExpected(entry.expected, right, `${entry.name} typed owner`)
    assert.deepEqual(left, right, `${entry.name} parity`)
    assert.deepEqual(snapshot(leftArgs), leftBefore, `${entry.name} compatibility path no mutation`)
    assert.deepEqual(snapshot(rightArgs), rightBefore, `${entry.name} typed owner no mutation`)
  }
})

test("repeated invocation is deterministic across frozen and captured edge inputs", () => {
  const cases = correctionCases()
  for (const record of cases) {
    const first = observe(() => wrapper.proposeFor(record, record.context))
    const second = observe(() => wrapper.proposeFor(record, record.context))
    const third = observe(() => typed.proposeFor(record, record.context))
    assert.deepEqual(first, second, `${record.id} repeated proposal`)
    assert.deepEqual(first, third, `${record.id} typed proposal`)
  }
  for (const entry of ORACLE.correction_edges) {
    const first = observe(() => invoke(wrapper, entry, revive(entry.args)))
    const second = observe(() => invoke(wrapper, entry, revive(entry.args)))
    const third = observe(() => invoke(typed, entry, revive(entry.args)))
    assert.deepEqual(first, second, `${entry.name} repeated compatibility path`)
    assert.deepEqual(first, third, `${entry.name} repeated typed owner`)
  }
})

test("deliberate oracle drift is rejected by the evidence comparator", () => {
  const valueEntry = ORACLE.correction_edges.find((entry) => entry.expected.ok)
  assert.ok(valueEntry)
  const valueActual = observe(() => invoke(wrapper, valueEntry, revive(valueEntry.args)))
  assert.doesNotThrow(() => assertExpected(valueEntry.expected, valueActual, "drift-value"))
  assert.throws(
    () =>
      assertExpected(
        { ...valueEntry.expected, json: `${valueEntry.expected.json}drift` },
        valueActual,
        "drift-value",
      ),
    /oracle drift for drift-value: json/,
  )
  const throwEntry = ORACLE.correction_edges.find((entry) => !entry.expected.ok)
  assert.ok(throwEntry)
  const throwActual = observe(() => invoke(wrapper, throwEntry, revive(throwEntry.args)))
  assert.doesNotThrow(() => assertExpected(throwEntry.expected, throwActual, "drift-throw"))
  assert.throws(
    () =>
      assertExpected(
        { ...throwEntry.expected, throws: "TypeError: drift" },
        throwActual,
        "drift-throw",
      ),
    /oracle drift for drift-throw: throw/,
  )
})

test("typed owner is pure: allowed imports only, acyclic, effect-free and free of forbidden tokens", () => {
  const source = readFileSync(TYPED_PATH, "utf8")
  const code = stripComments(source)
  const specifiers = [...code.matchAll(/import\s+[^;]*?from\s+"([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(specifiers.slice().sort(), ["node:crypto"])
  assert.deepEqual(
    specifiers.filter((specifier) => specifier.startsWith(".")),
    [],
    "no local import in this owner",
  )
  assert.doesNotMatch(code, /\bimport\s*\(/)
  assert.doesNotMatch(code, /\brequire\s*\(/)
  assert.doesNotMatch(code, /scripts\/lib/)

  const forbiddenEffects = [
    /\bnode:(?:fs|fs\/promises|child_process|worker_threads|cluster|dgram|net|tls|http|http2|https|dns|os|process|readline|repl|vm|v8|inspector|async_hooks|diagnostics_channel|perf_hooks|timers|timers\/promises|module|wasi|sqlite|test|assert)\b/,
    /\bprocess\./,
    /\bDate\b/,
    /\bMath\.random\b/,
    /\bperformance\b/,
    /\b(?:fetch|XMLHttpRequest|WebSocket)\b/,
    /\b(?:setTimeout|setInterval|setImmediate)\b/,
    /\b(?:writeFile|appendFile|createWriteStream|mkdirSync|rmSync|unlinkSync|renameSync)\b/,
    /\b(?:spawn|spawnSync|execFile|execFileSync|execSync)\b/,
    /\b(?:openai|anthropic|ollama|modelProvider)\b/i,
  ]
  for (const pattern of forbiddenEffects) {
    assert.doesNotMatch(code, pattern, `forbidden effect ${pattern}`)
  }
  const forbiddenTokens = [
    new RegExp("\\b" + "a" + "ny\\b"),
    new RegExp("\\b" + "a" + "s\\s+[A-Za-z_][A-Za-z0-9_]*\\b"),
    new RegExp("[A-Za-z0-9_" + "\\)" + "\\]]" + "!" + "(?!=)"),
    new RegExp("@" + "ts-" + "ignore"),
    new RegExp("@" + "ts-" + "expect-" + "error"),
    new RegExp("@" + "ts-" + "nocheck"),
  ]
  for (const pattern of forbiddenTokens) {
    assert.doesNotMatch(source, pattern, `forbidden token ${pattern} in typed source`)
    assert.doesNotMatch(code, pattern, `forbidden token ${pattern} in typed code`)
  }

  const resolveLocal = (fromFile, specifier) => resolve(dirname(fromFile), specifier)
  const localImports = (file) =>
    [...stripComments(readFileSync(file, "utf8")).matchAll(/from\s+"([^"]+)"/g)]
      .map((match) => match[1])
      .filter((specifier) => specifier.startsWith("."))
      .map((specifier) => resolveLocal(file, specifier))
  const state = new Map()
  const visited = new Set()
  const visit = (file, trail) => {
    if (state.get(file) === "gray") throw new Error(`import cycle: ${[...trail, file].join(" -> ")}`)
    if (state.get(file) === "black") return
    state.set(file, "gray")
    visited.add(file)
    for (const next of localImports(file)) visit(next, [...trail, file])
    state.set(file, "black")
  }
  visit(TYPED_PATH, [])
  assert.deepEqual([...visited].sort(), [TYPED_PATH].sort())

  const wrapperSource = readFileSync(WRAPPER_PATH, "utf8")
  const wrapperCode = stripComments(wrapperSource)
  const reexports = [...wrapperCode.matchAll(/export\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g)]
  assert.equal(reexports.length, 1)
  assert.equal(reexports[0][2], "../../src/capabilities/decisions/correction-proposal.ts")
  const reexported = reexports[0][1]
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .sort()
  assert.deepEqual(reexported, ORACLE.exports.names)
  assert.doesNotMatch(wrapperCode, /\b(?:function|const|let|var|class|if|else|for|while|return|await|new)\b/)
  assert.doesNotMatch(wrapperCode, /\b(?:process\.|Date|Math\.random|performance|fetch|setTimeout|writeFile|appendFile|spawn|exec|require)\b/)
  for (const pattern of forbiddenTokens) {
    assert.doesNotMatch(wrapperSource, pattern, `forbidden token ${pattern} in wrapper source`)
    assert.doesNotMatch(wrapperCode, pattern, `forbidden token ${pattern} in wrapper code`)
  }
})

test("read-only correction corpus checker output matches captured pre-extraction bytes without writes", () => {
  const before = treeHash(CORRECTION_ROOT)
  const run = () =>
    spawnSync(process.execPath, [CHECKER_PATH, CORRECTION_ROOT], {
      cwd: REPO,
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "C", TZ: "UTC" },
    })
  const expected = ORACLE.meta.checkers["correction-corpus"]
  const normalizeOutput = (text) => text.replaceAll(REPO, "<REPO>")
  const first = run()
  const second = run()
  const firstStdout = normalizeOutput(first.stdout)
  const firstStderr = normalizeOutput(first.stderr)
  assert.equal(first.status, expected.status, "checker status")
  assert.equal(sha256Text(firstStdout), expected.stdout_sha256, "checker stdout hash")
  assert.equal(Buffer.byteLength(firstStdout), expected.stdout_bytes, "checker stdout bytes")
  assert.equal(sha256Text(firstStderr), expected.stderr_sha256, "checker stderr hash")
  assert.equal(second.stdout, first.stdout, "repeated stdout")
  assert.equal(sha256Text(normalizeOutput(second.stderr)), expected.stderr_sha256, "repeated stderr")
  const report = JSON.parse(first.stdout)
  assert.deepEqual(report.summary, { errors: 0, warnings: 0 })
  assert.equal(report.caseCount, 60)
  assert.equal(treeHash(CORRECTION_ROOT), before, "checker leaves corpus unchanged")
})
