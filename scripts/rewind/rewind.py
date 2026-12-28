#!/usr/bin/env python3
"""rewind: turn a git repo into one woven history file.

Every line ever written is stored once, in file order, with the commit that
wrote it and the commit that removed it. The state at commit t is then a plain
filter: born <= t < died. No diffs are replayed, so scrubbing backwards costs
the same as forwards.

usage: python3 rewind.py <repo> <out.json>
"""
import json, re, subprocess, sys

SKIP = re.compile(r'(^|/)(package-lock\.json|\.env[^/]*|google[0-9a-f]+\.html|CNAME|[^/]+\.(ico|png|jpe?g|webp|mp4|woff2?|ttf|pdf))$', re.I)
SECRET = re.compile(r'AIza[0-9A-Za-z_\-]{20,}|(?<=api_key=)\w{16,}|\b[0-9a-f]{32}\b')
EMAIL = re.compile(r'[\w.+-]+@[\w-]+\.[a-z]{2,}', re.I)
MAXCOL = 160

def git(repo, *a):
    return subprocess.run(['git', '-C', repo, '-c', 'core.quotepath=off', *a],
                          capture_output=True, check=True).stdout.decode('utf-8', 'replace')

def clean(s):
    s = EMAIL.sub('[email]', SECRET.sub('[removed]', s.rstrip('\r').replace('\t', '  ')))
    return s if len(s) <= MAXCOL else s[:MAXCOL] + '…'

def weave(repo):
    empty = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
    log = git(repo, 'log', '--reverse', '--first-parent', '--format=%H%x1f%at%x1f%aI%x1f%an%x1f%s%x1f%P').strip().split('\n')
    commits, files, live = [], [], {}      # live: path -> file record
    prev = empty
    for t, row in enumerate(log):
        h, _, iso, author, subj, parents = row.split('\x1f')
        # A merge whose subject says nothing borrows the subject of what it merged.
        if subj.startswith('Merge pull request') and len(parents.split()) > 1:
            subj = git(repo, 'log', '-1', '--format=%s', parents.split()[1]).strip()
        commits.append(dict(h=h[:7], d=iso[:16], a=author, s=subj, add=0, rm=0))
        diff = git(repo, 'diff', '-U0', '-M40%', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', prev, h)
        prev = h
        for part in re.split(r'^diff --git ', diff, flags=re.M)[1:]:
            head, *hunks = re.split(r'^(?=@@ )', part, flags=re.M)
            def grab(p):
                m = re.search(p, head, re.M); return m and m.group(1).rstrip('\t')
            old, new = grab(r'^rename from (.*)$'), grab(r'^rename to (.*)$')
            if not new:
                old, new = grab(r'^--- a/(.*)$'), grab(r'^\+\+\+ b/(.*)$')
            path = new or old
            if not path or SKIP.search(path) or 'Binary files' in head: continue
            f = live.pop(old, None) if old else None
            if f is None:
                f = dict(names=[], w=[]); files.append(f)
            if new:
                if not f['names'] or f['names'][-1][1] != new: f['names'].append([t, new])
                live[new] = f
            else:
                f['names'].append([t, None])
            alive = [e for e in f['w'] if e[1] is None]
            pos = {id(e): i for i, e in enumerate(f['w'])}
            ins = []
            for hk in hunks:
                first, *body = hk.split('\n')
                a, an = re.match(r'@@ -(\d+)(?:,(\d+))? ', first).groups()
                a, an = int(a), int(an) if an is not None else 1
                gone = alive[a-1:a-1+an] if an else []
                for e in gone: e[1] = t
                after = a - 1 + an if an else a
                at = pos[id(alive[after-1])] + 1 if after else 0
                add = [[t, None, clean(l[1:])] for l in body if l.startswith('+')]
                commits[t]['add'] += len(add); commits[t]['rm'] += len(gone)
                ins.append((at, add))
            for at, add in reversed(ins): f['w'][at:at] = add
    return commits, [f for f in files if f['w']], live

def check(repo, files, live):
    """The last frame must equal the working tree, line count for line count."""
    for path, f in live.items():
        want = git(repo, 'show', 'HEAD:' + path).split('\n')
        if want[-1] == '': want.pop()
        got = [e[2] for e in f['w'] if e[1] is None]
        assert got == [clean(l) for l in want], path

if __name__ == '__main__':
    repo, out = sys.argv[1:3]
    commits, files, live = weave(repo)
    check(repo, files, live)
    n = len(commits)
    data = dict(commits=commits, files=[dict(n=f['names'], b=[e[0] for e in f['w']],
            d=[n if e[1] is None else e[1] for e in f['w']], l=[e[2] for e in f['w']]) for f in files])
    json.dump(data, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(n, 'commits', len(files), 'files', sum(len(f['w']) for f in files), 'lines ever; final frame verified on', len(live), 'files')
