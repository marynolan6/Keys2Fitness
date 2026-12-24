# Client progress photos (K2F-131)

Open **Client → Progress → Progress photos**. The section names the selected demo client. Each client starts with an empty gallery.

- **K2F-226, choose and preview:** Tap **Add progress photo** and choose a JPG or PNG up to 10 MiB. The app checks file size, type, and the image header. The preview must load before **Save photo** is available. The photo date defaults to today; use **Choose date** for an earlier photo. Cancel discards the draft. Use **Replace photo** to pick another file. If it fails validation, the previous photo remains in the preview.
- **K2F-227, gallery:** Saved photos show the chosen date and filename, newest date first. For photos on the same day, the most recently added appears first. Changing tabs retains the gallery for this app session. Switching demo clients shows only that client's photos.
- **K2F-228, compare:** Select two thumbnails, then tap **Compare photos**. The older photo is on the left and the newer one is on the right. Each image keeps its proportions and has its own date. At narrow widths the gallery uses rows, but the comparison stays side by side. Back returns to the gallery with the pair selected. Deselect either photo to choose another.

[Mobile web photo comparison](images/progress-photo-comparison.png) · The two images in this screenshot are illustrated test fixtures.

The gallery sits between **Weight over time** and **Your goals**. The three cards share their edges and heading alignment. [Spacing preview](images/progress-card-spacing.png)

## Prototype data and backend handoff

The shared picker retains an accepted file reference for the current session. Android reads the selected document through its provider, iOS uses a cache copy, and web uses an object URL. The gallery in `src/progressPhotos/progressPhotos.ts` groups references by demo client ID. Reloading clears the gallery; the app does not upload or alter the original images.

For durable storage, replace the in-memory gallery save/read operations with authenticated, client-scoped storage and metadata. Keep the chosen photo date separate from the upload timestamp. Validate the size and image contents again on the server before publishing a gallery entry.

## Verification

Run `npm run test:progress` from `K2F/` for file validation, size boundaries, date order, duplicate saves, comparison selection, and client isolation. Android checks covered JPG and PNG previews, two dated saves, side-by-side comparison and Back at 390 dp, 320 dp with 1.5× text, and 800 dp. At 390 dp, also checked canceled and invalid picks, an oversized replacement, and switching clients. Browser checks included an image with a valid header that failed to decode, three backdated saves, selection limits, and navigation back to the gallery.
