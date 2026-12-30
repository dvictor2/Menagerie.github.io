# Menagerie

A one-page view of the `pet` table in [`menagerie.sql`](menagerie.sql). Slide the date to see who was around and how old they were, filter by species, or drag cards into your own order.

The page reads `menagerie.sql` directly. To add a pet, add a row to the `INSERT` statement. Cats, dogs, birds, snakes and hamsters have portraits; any other species gets a paw print.

## Run it locally

```sh
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` from disk won't work, because browsers block pages on `file://` from reading other files.

## Updating the libraries

There is no build step. Motion, NumberFlow and dnd kit are bundled in `assets/vendor`. To refresh them, change the versions in `package.json`, then:

```sh
npm install && npm run vendor
```

Their licences are in `assets/vendor/LICENSES.txt`.
