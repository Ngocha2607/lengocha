# CV: AI Engineer (Applied AI)

A one-page CV for Applied AI roles, separate from the Senior Frontend Engineer CV in `cv/`.
The site does not link to it or serve it.

| Version | Vietnamese | English | Use |
| --- | --- | --- | --- |
| Designed | `Le-Ngoc-Ha-AI-Engineer.pdf` | `Le-Ngoc-Ha-AI-Engineer-EN.pdf` | sent directly to a person |
| One column | `Le-Ngoc-Ha-AI-Engineer-ATS.pdf` | `Le-Ngoc-Ha-AI-Engineer-EN-ATS.pdf` | job portals that parse the file |

Both versions are built from `content.vi.json` and `content.en.json`. Keep the two languages in step.
A bullet starting with `# ` is a group title inside a role.

```sh
node cv/ai-engineer/build.mjs      # designed version, with the checks described in cv/README.md
node cv/ai-engineer/build-ats.mjs  # one-column version (uses the machine's Arial); check it is still one page
```

The template, fonts and photo are shared with `cv/`.
