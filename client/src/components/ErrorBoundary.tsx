/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import {Component,type ReactNode} from 'react';
import {CircleAlert} from 'lucide-react';
export default class ErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){if(this.state.failed)return <main className="error-state"><CircleAlert size={32}/><h1>Something went wrong</h1><p>Your data is safe. Reload this view or return to the homepage.</p><button className="btn btn-primary" onClick={()=>location.reload()}>Reload view</button><a className="text-link" href="/">Return home</a></main>;return this.props.children;}
}
