# Review similar images after a batch upload

Which photos look alike even though the files have different sizes? Compare
the [perceptual hashes](https://cloudinary.com/documentation/ts_how_can_cloudinary_help_me_to_avoid_or_detect_duplicated_uploads_in_my_account)
in completed Cloudinary upload responses. No image downloads, account or
packages are needed for the sample.

## Compare four sample uploads

Use Node 24.24.0 or later on 24.x, or 26.15.1 or later on 26.x.
From this directory, run the offline example and tests.

```sh
node batch.mjs compare < sample.json
node --test review.test.mjs
```

Expect three matching pairs. `shop/side` and `shop/side-copy` share a
fingerprint. Each differs from `shop/side-web` by one bit.

The example counts pairs with at most two differing bits out of 64 and
shows the ten closest, breaking ties by input order. Tune that cutoff
against your own images. A match is a reason to compare photos by eye.
Never delete an image on the strength of its fingerprint alone.

## Use a completed batch

For future uploads in the [multiple upload example](../node-image-upload/upload-multiple.js),
pass `{ phash: true }` as the second argument to `cloudinary.uploader.upload`.
Keep the results from `const uploads = await Promise.all(imagesToUpload)`.
You can pass `fingerprints(uploads)` from `review.mts` to `review` directly.
The sample uses synthetic versions of those responses.

For a saved JSON array, replace `sample.json` in the commands with its path.
Use 2 to 3,000 successful image uploads from the same product environment,
each with a distinct `public_id`, `type: "upload"` and a 16-digit hexadecimal
`phash`. Keep the responses private. Missing fingerprints stop the comparison.

## Finish a larger review after the uploader exits

At 3,000 images there are 4,498,500 pairs. Keep small batches inline. If
the comparison needs to survive a restart, the optional steps below save
a job on one private, persistent disk. Only the IDs and fingerprints go
into the input file. Keep that file and the local queue out of Git.

**Already tried saving a job?** [Check the original request](#check-the-original-request).
Skip setup and never repeat the upload to check progress.

For a new trial, use npm 11 and Bash or Zsh. Stop if `batch.json` or
`first-job/` already exists. Review the code first. The second command
downloads and runs the Primitive First Worker generator.

```sh
node batch.mjs save < sample.json &&
  npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.87.0 --init --from './review.mts#review'
```

Check `batch.json` (256 KiB maximum), the generated worker and the entry
in `first-job/job.json`. Skip the generator's demo. Save one request.

```sh
node first-job/worker.mjs request photos-1 < batch.json
```

### Check the original request

Open another terminal in the same directory on the original disk. Even if
the save reply went missing, use the original input and ID.

```sh
node first-job/worker.mjs confirm photos-1 < batch.json
```

Require `photos-1`. On `conflict`, a missing queue or any error, stop
and check the original files. For `pending`, run the worker once if no
other worker is active. For `succeeded`, skip straight to the result.

```sh
node first-job/worker.mjs work-checked photos-1 < batch.json
```

After `succeeded`, read the saved result. Repeat this read to retrieve
the same pairs without running the comparison again.

```sh
node first-job/worker.mjs result-checked photos-1 < batch.json
```
