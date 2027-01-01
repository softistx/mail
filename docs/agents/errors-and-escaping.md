# Errors and escaping

## The inherited invariant

From `nxgt-janus/AGENTS.md`, and before it `nxgt-ory`:

> **An absence is `null`. A failure throws.**

What it means here:

- A transport that could not hand the message over **throws** — never answers
  `false`, never logs and returns.
- A catalogue that does not parse, a key missing in one locale, an argument
  one locale uses and another does not, a template calling an unknown key:
  **the build fails**, naming the template, the locale and the key.
- At send time, a missing variable, an unknown e-mail or locale **throws**.

A refusal at **wiring** time (a bad option passed to a factory or a plugin) is
a bare `TypeError`. A refusal at **call** time is a class with a `code`, the
codes a union of `SCREAMING_SNAKE` literals so a `switch` is exhaustive.
A **build failure** is a plain `Error` naming the locale, the template and the
key — nothing catches it but the person reading the build's output. So is a
refusal of `createTranslator`'s `t` (an unknown key or language, a message
that does not format), and of the renderer's `render` (an unknown e-mail or
locale, a missing or unknown variable): each is a mistake in the code or the
catalogues, never a condition a caller would `switch` on. An argument of the
wrong type at call time (variables that are not an object, a value that is
not text) is a `TypeError`, as at wiring. **`send` is the exception**: a message
field of the wrong type is a `MailRefused`, as every other refusal of the
message is, because a transport's caller handles one class for "this message
cannot go" and the conformance cases hold every transport to it. The one `render` refusal a caller
handles is a URL value it will not write: `MailRefused`, since the URL may
come from outside and sending it again unchanged fails again. Given the
build's `MailEmails`, the same mistakes but the URL's value are compile errors
first, for a literal name and variables written at the call; the run-time
checks stay, for every other call.

A message reports **a shape, never a value**: never a recipient address, never
a subject, never a link — a link in a verification e-mail is a credential.

---

## Escaping is the renderer's job, not the author's

- A value only known at send time is a **placeholder** in the built file
  (`placeholder('name')` writes `{{ name }}`). The renderer **HTML-escapes**
  it in `html` and leaves it as is in `text`.
- A placeholder that starts a URL attribute (`href`, `src`, `background`,
  `poster`, `action`) must be filled with an `http:`, `https:` or `mailto:`
  URL; anything else is refused at send time with `MailRefused`. The build
  records which placeholders sit there, in the manifest — not which
  attribute, so `mailto:` is accepted in a `src` too, where it runs nothing.
- The subject is a message like any other, translated, and stripped of line
  breaks — a header injection is a line break in a subject.
- `url.base` stays off for links: it would prefix a placeholder.
