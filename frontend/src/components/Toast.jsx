import React from 'react';
import {CheckCircle2,AlertCircle} from 'lucide-react';
import {useStore} from '../context/StoreContext';
export default function Toast(){const {toast}=useStore();if(!toast)return null;return <div className={`toast ${toast.type}`}>{toast.type==='error'?<AlertCircle/>:<CheckCircle2/>}<span>{toast.message}</span></div>}
