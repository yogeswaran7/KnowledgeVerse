# Submission checklist

The supplied competition brief gives **30 November 2026 at 11:59 PM India time** and permits one submission. Confirm the organizer’s page is still accepting entries. The owner makes the final submission.

## Prepare the evidence

- [ ] Start the clean, keyless sample from the [project README](../README.md). Open the [implementation status](IMPLEMENTATION_STATUS.md) and [test report](TEST_REPORT.md) for current verification and limitations.
- [ ] Upload the [original Class 5 textbook](<../samples/Class 5 Science — How Plants Make Food.pdf>). Complete the mission in a disposable profile. Verify the earned object and inspect the report after a refresh.
- [ ] Test an adult’s actual Tamil speech, the editable transcript, and audible playback before recording. Use the [2:45 recording script](DEMO_SCRIPT.md). Disclose the typed or caption fallback when used.
- [ ] Play the final video from start to finish. Set visibility to Public or Unlisted, verify the URL opens while logged out, and check the video is under three minutes.
- [ ] Open the [eight-slide PDF pitch deck](KnowledgeVerse_Pitch_Deck.pdf) and confirm its screenshots match the demonstrated build. The [deck generator](build_deck.py) uses the original sample page and the PNGs in [screenshots](screenshots/). To regenerate it, install `reportlab pypdf pillow` in a separate Python environment and run `python submission/build_deck.py` from the repository root.

## Publish the source after owner approval

1. Inspect `git status --short`, `git diff --cached --name-only`, and `git remote -v`. Confirm the proposed source contains the original samples and submission artifacts. Keep models, environment files, uploaded books, database files and recordings private. Check the staged README, license and third-party notices.
2. With the prepared commit in place, check `gh auth status` and confirm the desired account and repository name. If using the name **KnowledgeVerse**, confirm that the account has no conflicting repository and the checkout has no existing `origin` before running:

   ```bash
   gh repo create KnowledgeVerse --public --source=. --remote=origin --push
   gh repo view --json url,visibility
   ```

3. If GitHub CLI is unavailable, create an empty public repository through the owner's GitHub account. Copy its actual HTTPS clone URL. From the reviewed checkout, if `origin` is unused, run:

   ```bash
   printf 'Paste the new GitHub HTTPS clone URL: '
   IFS= read -r kv_repo_url
   git remote add origin "$kv_repo_url"
   git push -u origin HEAD
   ```

   If an existing remote points elsewhere, preserve it and use a fresh remote name. Verify the published list of files and run the documented setup from a clean clone. Open the public repository while logged out, then copy its verified URL.

## Complete the organizer’s form

- [ ] Select **Start your submission** on the organizer’s actual page.
- [ ] Enter the public GitHub URL and the verified YouTube URL.
- [ ] Attach **KnowledgeVerse_Pitch_Deck.pdf**.
- [ ] Enter a hosted URL only if a deployed build works from a fresh session. The local Mac URL is for the demonstration machine.
- [ ] Review the entry, permissions, deadline, links and PDF before the one permitted submission. Save the organizer’s confirmation after submitting.

The prepared Mac also has a 2:17 recording in this folder named **KnowledgeVerse_Demo.mp4**. Preview it and use the synthetic-input description from the recording guide if publishing that cut. It is kept out of Git.
