/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
export default {
  theme: {
    colors: {transparent:'transparent',current:'currentColor',canvas:'var(--canvas)',surface:'var(--surface)',ink:'var(--ink)',muted:'var(--ink-2)',primary:'var(--primary)',human:'var(--human)',resolved:'var(--resolved)',waiting:'var(--waiting)',alert:'var(--alert)',line:'var(--line)'},
    spacing: Object.fromEntries([1,2,3,4,5,6,8,10,14,20].map(n=>[String(n),`var(--s-${n})`])),
    borderRadius:{input:'var(--r-input)',card:'var(--r-card)',bubble:'var(--r-bubble)',dialog:'var(--r-dialog)'},
    boxShadow:{popover:'var(--shadow-1)',dialog:'var(--shadow-2)',lift:'var(--shadow-lift)'},
    fontFamily:{sans:'var(--font-ui)',mono:'var(--font-mono)'},
    fontSize:{display:'var(--text-display)',h1:'var(--text-h1)',h2:'var(--text-h2)',h3:'var(--text-h3)',chat:'var(--text-chat)',body:'var(--text-body)',sm:'var(--text-sm)',label:'var(--text-label)',figure:'var(--text-figure)'},
  },
};
