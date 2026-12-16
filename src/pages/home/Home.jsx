import React,{useEffect} from 'react'
import { animateHomeElements } from '../../animation/gsap'
import Navbar from '../../components/Navbar'
const Home = () => {
  useEffect(() => {
    animateHomeElements();
     // Ensure audio plays automatically
   
     
  }, []);

  return (
    <div className='bg-[#FCEEDC] w-full h-[100dvh] flex justify-center items-end lg:items-center relative overflow-hidden'>
 
<Navbar />
      {/* Yellow Circle */}
      <div className='absolute z-0 w-[115vw] h-[115vw] max-w-[700px] max-h-[700px] lg:max-w-none lg:max-h-none lg:w-250 lg:h-250 bg-[#efb556] rounded-full bottom-[16vh] lg:bottom-auto lg:top-70 yellow-cirlce'></div>
      {/* Image */}
      <div className='relative z-50 flex justify-center items-end w-full lg:w-auto pointer-events-none'>
        <img className='w-[125vw] max-w-[560px] lg:w-auto lg:max-w-none lg:scale-155 lg:mt-30 z-10 object-contain' src="krishna.png" alt="Krishna" />
      </div>
      {/* Left Side Image */}
      <img
        className='absolute left-0 bottom-0 transform w-[58vw] max-w-[260px] lg:max-w-none lg:w-[250px] h-full left-image'
        src="banana.png"
        alt="Left Side"
      />
        {/* Right Side Image */}
        <img
        className='absolute z-0 right-0 opacity-0.5 bottom-0 transform scale-x-[-1] w-[58vw] max-w-[260px] lg:max-w-none lg:w-[250px] h-full right-image'
        src="banana.png"
        alt="Left Side"
      />
    </div>
  )
}

export default Home