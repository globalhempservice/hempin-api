"""python -m hempin law FR  (a tiny command line; the full one is `npx hempin`)."""
import sys

from . import Client, HempinError

USAGE = "usage: python -m hempin {companies|tenders|events|law|term|company|company-tenders} [words]"


def main(argv=None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    if not args or args[0] in ("-h", "--help"):
        print(USAGE)
        return 0
    cmd, words = args[0].replace("-", "_"), " ".join(args[1:]) or None
    c = Client()
    try:
        if cmd in ("companies",):
            out = c.companies(query=words)
        elif cmd in ("tenders", "events"):
            out = getattr(c, cmd)(country=words)
        elif cmd in ("law", "term", "company", "company_tenders") and words:
            out = getattr(c, cmd)(words)
        else:
            print(USAGE, file=sys.stderr)
            return 2
    except HempinError as e:
        print(f"hempin: {e}", file=sys.stderr)
        return 1
    print(out.get("summary", ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
