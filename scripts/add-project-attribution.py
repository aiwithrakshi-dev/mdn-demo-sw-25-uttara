# Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged.
"""Apply project-level credits without removing third-party notices or executing code."""
import pathlib, subprocess, json
ROOT=pathlib.Path(__file__).resolve().parents[1]
TEXT='Project attribution: Designed and developed by https://www.mydesignnexus.in/ — mydesignnexus. Third-party licenses and provenance remain unchanged.'
# ASCII comments keep tooling/encoding expectations stable.
TEXT=TEXT.replace('—','-')
paths=set(subprocess.check_output(['git','ls-files'],cwd=ROOT,text=True).splitlines())
paths.update(subprocess.check_output(['git','ls-files','--others','--exclude-standard'],cwd=ROOT,text=True).splitlines())
changed=[];covered=[];commented=[]
slash={'.ts','.tsx','.js','.mjs','.cjs','.jsx','.css'}
hash_ext={'.py','.sh','.yaml','.yml'}
for rel in sorted(paths):
 p=ROOT/rel
 if not p.is_file() or any(part in {'node_modules','dist','.git'} for part in p.parts):continue
 if p.suffix in slash: comment='/* '+TEXT+' */\n'
 elif p.suffix=='.sql':comment='-- '+TEXT+'\n'
 elif p.suffix in hash_ext and p.name!='pnpm-lock.yaml':comment='# '+TEXT+'\n'
 elif p.suffix in {'.html','.svg'}:comment='<!-- '+TEXT+' -->\n'
 elif p.name in {'Dockerfile','.dockerignore','.gitignore'}:comment='# '+TEXT+'\n'
 else:
  if p.suffix=='.json' or p.name=='pnpm-lock.yaml':covered.append(rel)
  continue
 commented.append(rel)
 s=p.read_text()
 if TEXT not in s:
  if s.startswith('#!'):
   first,rest=s.split('\n',1);s=first+'\n'+comment+rest
  elif (p.suffix=='.html' and s.lower().startswith('<!doctype')) or (p.suffix=='.svg' and s.startswith('<?xml')):
   first,rest=s.split('\n',1);s=first+'\n'+comment+rest
  elif p.name=='Dockerfile' and s.startswith('# syntax='):
   first,rest=s.split('\n',1);s=first+'\n'+comment+rest
  else:s=comment+s
  p.write_text(s);changed.append(rel)
  
manifest={'credit':'Designed and developed by https://www.mydesignnexus.in/','watermark':'mydesignnexus','scope':'Project-level design/development attribution supplied by the user. Existing third-party licenses/authorship notices are retained; this is not a claim to authorship of dependencies. Non-comment configuration/data formats are covered here rather than made invalid.','commentedSourceFiles':sorted(commented),'nonCommentFiles':covered}
(ROOT/'ATTRIBUTION_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(f'Added attribution to {len(changed)} source/configuration files; preserved third-party notices.',flush=True)
