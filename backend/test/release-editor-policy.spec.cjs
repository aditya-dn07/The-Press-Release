let policy, states, contract;
beforeAll(async () => {
  policy = await import("../dist/releases/format.js");
  states = await import("../dist/releases/state.js");
  contract = await import("../dist/releases/contracts.js");
});
it("checks every client status pair against the approved transition table", () => {
  for (const from of states.statuses)
    for (const to of states.statuses)
      expect(states.allows("client", from, to)).toBe(
        [
          "Draft:Submitted",
          "Submitted:Draft",
          "ChangesRequested:Resubmitted",
        ].includes(from + ":" + to),
      );
});
it("rejects Auckland overlaps/gaps and converts winter/summer to UTC", () => {
  expect(() => policy.aucklandToUtc("2027-09-26T02:30")).toThrow(
    /does not exist/,
  );
  expect(() => policy.aucklandToUtc("2027-04-04T02:30")).toThrow(/twice/);
  expect(policy.aucklandToUtc("2027-07-01T12:00")).toBe(
    "2027-07-01T00:00:00.000Z",
  );
  expect(policy.aucklandToUtc("2027-01-01T12:00")).toBe(
    "2026-12-31T23:00:00.000Z",
  );
  expect(() => policy.aucklandToUtc("2027-02-30T12:00")).toThrow();
});
it("renders the supported subset and safely escapes legacy HTML and hostile links", () => {
  expect(policy.contentError('> A quotation\n> — Named person')).toBeNull();
  const html = policy.renderBody(
    "## Heading\n\n**bold** *italic* [safe](https://example.invalid?a=1&b=2)\n\n- item\n- next\n\n1. first\n2. second\n\n> quotation\n> — Attribution",
  );
  for (const token of [
    "<h2>",
    "<strong>",
    "<em>",
    "<ul>",
    "<ol>",
    "<blockquote>",
    "nofollow noopener noreferrer",
  ])
    expect(html).toContain(token);
  const hostile = policy.renderBody(
    "<script>alert(1)</script> [x](javascript:alert) [x](data:text/html,attack)",
  );
  expect(hostile).not.toMatch(/<script|href="(?:javascript|data):/);
  expect(hostile).toContain("&lt;script&gt;");
  for (const body of [
    "<img onerror=attack>",
    "[x](javascript:alert)",
    "[x](data:text/html,attack)",
    "![x](https://example.invalid/a)",
    "| a | b |",
  ])
    expect(policy.contentError(body)).toBeTruthy();
});
it("defines word counting once and validates all field boundaries", () => {
  expect(
    policy.wordCount(
      "**one** don't two-part [three](https://example.invalid/four)",
    ),
  ).toBe(4);
  for (const [key, max] of Object.entries({
    title: 150,
    summary: 300,
    byline: 100,
    location: 100,
    seoTitle: 70,
    seoDescription: 170,
    boilerplate: 1500,
  })) {
    expect(
      contract.patchInput.safeParse({ revision: 0, [key]: "x".repeat(max) })
        .success,
    ).toBe(true);
    expect(
      contract.patchInput.safeParse({ revision: 0, [key]: "x".repeat(max + 1) })
        .success,
    ).toBe(false);
  }
  const id = "4af3eabc-2ec8-45e8-9237-8841464e7bd5";
  for (const [key, max] of Object.entries({
    industries: 3,
    topics: 5,
    tags: 10,
  })) {
    expect(
      contract.patchInput.safeParse({
        revision: 0,
        [key]: Array(max).fill(key === "tags" ? "tag" : id),
      }).success,
    ).toBe(true);
    expect(
      contract.patchInput.safeParse({
        revision: 0,
        [key]: Array(max + 1).fill(key === "tags" ? "tag" : id),
      }).success,
    ).toBe(false);
  }
  expect(
    contract.patchInput.safeParse({ revision: 0, tags: ["x".repeat(30)] })
      .success,
  ).toBe(true);
  expect(
    contract.patchInput.safeParse({ revision: 0, tags: ["x".repeat(31)] })
      .success,
  ).toBe(false);
  for (const key of [
    "status",
    "organisationId",
    "skipRevision",
    "language",
    "type",
    "media",
  ])
    expect(
      contract.patchInput.safeParse({ revision: 0, [key]: "Published" })
        .success,
    ).toBe(false);
  for (const key of ["title", "summary", "body", "seoTitle", "seoDescription"])
    expect(
      contract.patchInput.safeParse({
        revision: 0,
        [key]: "<script>alert(1)</script>",
      }).success,
    ).toBe(false);
});
