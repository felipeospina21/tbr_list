# Google Books First Overview

Date: 2026-09-01

## Summary

The book search flow now uses Google Books as the primary source and keeps Hardcover as a targeted enrichment layer. The visible result list still uses the existing `SearchBook` shape, so the reading-list UI and persistence path continue to work without a schema change.

## What Changed

- Replaced the `/api/book-search` provider path with Google Books first.
- Added a Google Books mapper that normalizes volume data into `SearchBook`.
- Kept Hardcover as a fallback enrichment source for missing metadata such as moods, description, cover, publisher, dates, and ratings.
- Preserved the existing book storage flow through `addBookToReadingList` and `upsertBook`.
- Threaded `sourceBookId` through the reading-list query so Google-sourced results can be matched reliably in the UI.
- Tightened duplicate detection in the search results list so Google volume IDs participate in added-book checks.

## Files Touched

- [src/app/api/book-search/route.ts](/home/felipe/projects/tbr_list/src/app/api/book-search/route.ts)
- [src/features/search/api/bookSearchResponse.ts](/home/felipe/projects/tbr_list/src/features/search/api/bookSearchResponse.ts)
- [src/features/search/api/searchGoogleBooks.ts](/home/felipe/projects/tbr_list/src/features/search/api/searchGoogleBooks.ts)
- [src/features/search/components/SearchSuggestions.tsx](/home/felipe/projects/tbr_list/src/features/search/components/SearchSuggestions.tsx)
- [src/features/readingList/server/commands/addBookToReadingList.ts](/home/felipe/projects/tbr_list/src/features/readingList/server/commands/addBookToReadingList.ts)
- [src/features/readingList/server/queries/getReadingListWithBooks.ts](/home/felipe/projects/tbr_list/src/features/readingList/server/queries/getReadingListWithBooks.ts)

## Test Coverage Added

- Google Books response mapping for missing and populated metadata.
- Hardcover enrichment gating to avoid unnecessary secondary lookups.
- Route-level handling for short queries, successful searches, and failures.
- Persistence regression coverage for Google-sourced books flowing through the write path.

## Notes

- I did not run the new tests in this session.
- TypeScript typechecking passed with `pnpm exec tsc --noEmit`.
