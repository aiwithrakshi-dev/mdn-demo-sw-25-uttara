/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useData, APP_NAME, type Session } from '@/lib/api';
import { Loading } from '@/components/ui/uttara';
import SiteAttribution from '@/components/SiteAttribution';
import Shell from '@/app/Shell';
import './styles/attribution.css';
import {canAccess} from '@/lib/permissions';
import {Panel} from '@/components/ui/uttara';
const Dashboard = lazy(()=>import('@/features/Dashboard'));
const Marketing = lazy(()=>import('@/features/Marketing'));
const Auth = lazy(()=>import('@/features/Auth'));
const Inbox = lazy(()=>import('@/features/Inbox'));
const Live = lazy(()=>import('@/features/Live'));
const Chat = lazy(()=>import('@/features/Chat'));
const WorkspacePages = lazy(()=>import('@/features/WorkspacePages'));
function Protected({page}:{page:string}) { const location=useLocation();const session = useData<Session>('/session'); if(session.isLoading)return <Loading/>;if(!session.data)return <Navigate to="/login" replace/>; const resolvedSession=session.data.org?session.data:{...session.data,org:{id:'platform',name:'Platform administration',slug:'',aiEnabled:false,isDemo:false}};if(!canAccess(session.data.user.role,page,location.pathname))return <Shell session={resolvedSession}><Panel title="This view isn't available for your role"><p>Your workspace role does not allow access to this page. Use the navigation to open an available view.</p></Panel></Shell>; return <Shell session={resolvedSession}><Suspense fallback={<Loading/>}>{page==='dashboard'?<Dashboard session={resolvedSession}/>:page==='inbox'?<Inbox session={resolvedSession}/>:page==='live'?<Live session={resolvedSession}/>:<WorkspacePages page={page} session={resolvedSession}/>}</Suspense></Shell>; }
export default function App() { const location=useLocation();useEffect(()=>{const page=location.pathname.split('/').filter(Boolean).pop()||'AI support for Indian D2C brands';document.title=`${page==='app'?'Dashboard':page.replace(/^./,s=>s.toUpperCase())} · ${APP_NAME}`;},[location.pathname]);return <><ErrorBoundary><TooltipProvider><Toaster richColors position="bottom-right"/><Suspense fallback={<Loading/>}><Routes><Route path="/" element={<Marketing/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/signup" element={<Auth mode="signup"/>}/><Route path="/forgot-password" element={<Auth mode="forgot"/>}/><Route path="/reset-password/:token" element={<Auth mode="reset"/>}/><Route path="/invite/:token" element={<Auth mode="invite"/>}/><Route path="/chat/:brandSlug" element={<Chat/>}/><Route path="/privacy" element={<Marketing legal="privacy"/>}/><Route path="/terms" element={<Marketing legal="terms"/>}/><Route path="/app" element={<Protected page="dashboard"/>}/><Route path="/app/inbox" element={<Protected page="inbox"/>}/><Route path="/app/inbox/:conversationId" element={<Protected page="inbox"/>}/><Route path="/app/live" element={<Protected page="live"/>}/>{['orders','returns','customers','knowledge','agent','automations','analytics','usage','activity','design-system','onboarding'].map(p=><Route key={p} path={'/app/'+p+'/*'} element={<Protected page={p}/>}/>)}<Route path="/app/orders/:id" element={<Protected page="orders"/>}/><Route path="/app/customers/:id" element={<Protected page="customers"/>}/><Route path="/app/settings/*" element={<Protected page="settings"/>}/><Route path="/admin/*" element={<Protected page="admin"/>}/><Route path="*" element={<Marketing legal="404"/>}/></Routes></Suspense></TooltipProvider></ErrorBoundary><SiteAttribution/></>; }
