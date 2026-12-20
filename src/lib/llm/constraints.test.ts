import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkPickConstraints, parseReleaseYear } from "./constraints";

describe("constraints", () => {
  it("parses release years from single years and ranges", () => {
    assert.equal(parseReleaseYear("2019"), 2019);
    assert.equal(parseReleaseYear("1998–2002"), 1998);
    assert.equal(parseReleaseYear("N/A"), null);
  });

  it("rejects mismatched era preferences", () => {
    assert.equal(
      checkPickConstraints(
        { year: "2022", genre: "Drama", rating: "8.1" },
        { q4: "A classic (pre-2000s)" },
      ).ok,
      false,
    );
    assert.equal(
      checkPickConstraints(
        { year: "1994", genre: "Drama", rating: "8.5" },
        { q4: "Modern (2010s–now)" },
      ).ok,
      false,
    );
    assert.equal(
      checkPickConstraints(
        { year: "1994", genre: "Drama", rating: "8.5" },
        { q4: "A classic (pre-2000s), Modern (2010s–now)" },
      ).ok,
      true,
    );
  });

  it("rejects horror when avoided and low ratings below floor", () => {
    assert.equal(
      checkPickConstraints(
        { year: "2018", genre: "Thriller, Horror", rating: "7.5" },
        { q5: "Horror or jump scares" },
      ).ok,
      false,
    );
    assert.equal(
      checkPickConstraints(
        { year: "2021", genre: "Comedy", rating: "4.2" },
        { q5: "Nothing — I'm open to everything" },
      ).ok,
      false,
    );
    assert.equal(
      checkPickConstraints(
        { year: "2021", genre: "Comedy", rating: "7.4" },
        { q5: "Horror or jump scares" },
      ).ok,
      true,
    );
  });
});
