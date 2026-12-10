import assert from "node:assert/strict";
import test from "node:test";
import {
  isMp4,
  readTaskId,
  readTaskState,
} from "../src/studio/video/treg-video";

test("reads Replicate task ids and states", () => {
  assert.equal(readTaskId("replicate", { id: "p1", status: "starting" }), "p1");
  assert.deepEqual(readTaskState("replicate", { status: "processing" }), {
    status: "running",
  });
  assert.deepEqual(
    readTaskState("replicate", {
      status: "succeeded",
      output: "https://replicate.delivery/a.mp4",
    }),
    { status: "done", videoUrl: "https://replicate.delivery/a.mp4" },
  );
  assert.equal(
    readTaskState("replicate", { status: "failed", error: "NSFW" }).status,
    "failed",
  );
  assert.equal(
    readTaskState("replicate", { status: "succeeded", output: null }).status,
    "failed",
  );
});

test("reads MiniMax task ids and states", () => {
  assert.equal(readTaskId("minimax", { task_id: "t1" }), "t1");
  assert.throws(() => readTaskId("minimax", { base_resp: {} }));
  assert.deepEqual(readTaskState("minimax", { status: "Processing" }), {
    status: "running",
  });
  assert.deepEqual(
    readTaskState("minimax", { status: "Success", file_id: 42 }),
    { status: "done", fileId: "42" },
  );
  assert.equal(readTaskState("minimax", { status: "Fail" }).status, "failed");
});

test("accepts only MP4 bytes", () => {
  const mp4 = Buffer.from("000000186674797069736f6d00000200", "hex");
  assert.equal(isMp4(mp4), true);
  assert.equal(isMp4(Buffer.from("<html>not a video</html>")), false);
});
