import React from 'react';
import { FaBell, FaSearch } from 'react-icons/fa'; 

export default function page() {
  const chartData = [
    { level: 'SD', users: 50 },
    { level: 'SMP', users: 130},
    { level: 'SMA', users: 200 },
  ];

  const MAX_VALUE = 200;



  return (
    <div>
      <div className='flex flex-row justify-between items-center'>
        <div>
          <h1 className='text-4xl text-primary-dark'>Welcome, Haikal</h1>
        </div>
        <div className='flex flex-row'>
          <button className='flex rounded-full w-8 h-8 items-center justify-center border-2'>
            <FaSearch className='xl text-primary hover:text-primary' />
          </button>
          <button className='flex rounded-full w-8 h-8 items-center justify-center border-2'>
            <FaBell className='xl text-primary-dark hover:text-primary' />
          </button>
          <button className='flex rounded-full w-8 h-8 items-center justify-center border-2'>
            <span className='text-primary'>A</span>
          </button>
        </div>
      </div>
      <main>
        <div className='w-full max-w-sm p-4 bg-white border border-gray-400'>
          <h2 className='text-lg font-medium text-primary-dark mb-6'>User Statistics</h2>
          <div className='flex h-48'>
            <div className='flex flex-col justify-between items-end text-xs text-primary-dark pr-2 pb-14'>
              <span>200</span>
              <span>150</span>
              <span>100</span>
              <span>50</span>
            </div>

            <div className='flex-1 flex items-end justify-around border-l border-b border-primary pt-2 pb-0'>
              {chartData.map((data, index) => {
                const heightPercentage = (data.users / MAX_VALUE) * 100;

                return (
                  <div key={index} className='flex flex-col items-center w-8 h-full'>
                    <div className='w-full h-full flex flex-col justify-end'>
                      <div className='w-full bg-primary' style={{ height: `${heightPercentage}%`}}></div>
                    </div>
                    <span className='text-xs text-primary mt-2 font-medium'>{data.level}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
