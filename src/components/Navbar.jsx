import React, { useEffect } from 'react';
import { gsap } from 'gsap';
import { useNavigate } from 'react-router-dom'
import InstallAppButton from './InstallAppButton'

const Navbar = () => {
    const navigate = useNavigate();
  useEffect(() => {
 

    gsap.fromTo(
        '.navbar-logo , .navbar-button',
        { autoAlpha: 0, y: -250 },
        { autoAlpha: 1, y: 0, duration: 3.5, ease: 'power2.out' }
      );
  }, []);

    const onChatClick = () => {
    // const chatUrl = 'https://chat.openai.com/chat';
//    alert("chat button clicked")
   navigate('/chat') // Replace with actual chat URL if needed
   
    }

    return (
      <div className="fixed top-2 sm:top-[-30px] left-1/2 transform -translate-x-1/2 w-[94%] sm:w-[90%] z-[9999] flex justify-between items-center bg-transparent px-1 sm:px-6 py-2">
    <img
  src="/logo2.png"
  alt="Chat with Krishna"
  className="navbar-logo w-24 h-24 sm:w-56 sm:h-56 object-contain shrink-0"
/>
<div className="navbar-button flex items-center gap-1.5 sm:gap-3 shrink-0">
  <InstallAppButton />
  <button className="flex items-center gap-2 rounded-full border border-[#d5b278] bg-[#fffdf7]/95 text-[#4a2d18] font-semibold px-3 sm:px-5 py-2 sm:py-3 shadow-md hover:-translate-y-0.5 hover:bg-[#f6ead3] transition text-sm sm:text-base whitespace-nowrap" onClick={() => navigate('/gita')}>
    <span>गीता पाठ</span><span aria-hidden="true">📖</span>
  </button>
  <button className="flex items-center gap-2 rounded-full border border-[#c65d18]/30 bg-gradient-to-br from-[#dd7528] to-[#c65d18] text-[#fffaf2] font-semibold px-3 sm:px-5 py-2 sm:py-3 shadow-md hover:-translate-y-0.5 hover:brightness-105 transition text-sm sm:text-base whitespace-nowrap" onClick={onChatClick}>
    <span>Chat</span><span aria-hidden="true">💬</span>
  </button>
</div>
      </div>
    );
  }
export default Navbar;
