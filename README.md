# Brace of Puzzles

Two small daily puzzles, the same for everyone. New ones arrive at midnight.

- **Rowlumn**: place 16 number tiles on a 4 x 4 board, one at a time, and score pairs, sets and runs in every row and column.
- **Snowbellish**: start with a three-letter word, then add one letter and rearrange to make a longer one. British spellings, up to 10 letters. Hints cost 5 points each: the first gives a letter to add, then each one after fills in the next letter of the word.

Play at https://christophyy95.github.io/brace-of-puzzles/

`daily.html` is a separate page: a daily checklist that links to these two games and to other makers' puzzles on their own sites. It doesn't copy or embed them. The list of games is at the top of its script.

## How it works

It is one static page (`index.html`) with no accounts, cookies, ads or tracking. The date picks the day's puzzles, and scores are kept only in each player's own browser, where **Clear my scores** on the front screen deletes them. GitHub hosts the site and logs visitors' IP addresses for security.

- `words.json`: the Snowbellish starting words and accepted words, built from SCOWL (see `words-licence.txt`)
- `fonts/`: Rubik and Fredoka, under the SIL Open Font Licence
