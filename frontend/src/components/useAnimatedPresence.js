import {useEffect,useState} from 'react';

export default function useAnimatedPresence(open,duration=260){
  const [mounted,setMounted]=useState(open);
  const [closing,setClosing]=useState(false);
  useEffect(()=>{
    if(open){setMounted(true);setClosing(false);return}
    if(!mounted)return;
    setClosing(true);
    const timer=window.setTimeout(()=>{setMounted(false);setClosing(false)},duration);
    return()=>window.clearTimeout(timer);
  },[open,mounted,duration]);
  return [mounted,closing];
}
