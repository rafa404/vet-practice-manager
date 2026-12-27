import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PawPrint } from 'lucide-react'
import { DashboardView } from './components/DashboardView'
import type { Appointment, Patient } from './types'
import './index.css'

const pets: Patient[] = [
  {_id:'p1',name:'Pip',species:'Cat',customerId:'Household A',age:'6 months',sex:'Unknown',active:true},
  {_id:'p2',name:'Scout',species:'Dog',customerId:'Household B',age:'2 years',sex:'Unknown',active:true},
  {_id:'p3',name:'Clover',species:'Rabbit',customerId:'Household C',age:'1 year',sex:'Unknown',active:true},
]
const visits: Appointment[] = pets.map((patient,i) => ({
  _id:'visit-'+i, patientId:patient, customerId:patient.customerId, clinicianId:'Demo clinician',
  date:'2030-04-12', startTime:(10+i)+':00', endTime:(10+i)+':30', status:'Confirmed',
  appointmentType:['First visit','Routine checkup','Grooming consult'][i],
}))
const summary = {
  totalCustomers:3,totalPatients:3,todaysAppointments:3,lowStockProducts:1,
  todayRevenue:840,monthlySales:2400,pendingDue:250,
  upcomingAppointments:visits, salesByType:{Consultations:1600, Supplies:800},
}
const activity = pets.map((pet,i)=>({_id:pet._id,actorName:'Sample staff',action:'Scheduled',entity:pet.name,createdAt:'2030-04-12T0'+(i+2)+':00:00Z'}))

export function Preview() {
  const [section,setSection]=useState('Dashboard')
  const [query,search]=useState('')
  const filtered=pets.filter(p=>(p.name+' '+p.species).toLowerCase().includes(query.toLowerCase().trim()))
  return <div className="mx-auto max-w-7xl">
    <header className="border-b bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <p className="inline-flex items-center gap-2 text-xl font-bold"><PawPrint aria-hidden className="text-blue-700"/>Fern Paw</p>
        <nav aria-label="Practice tour" className="flex flex-wrap gap-1">
          {['Dashboard','Patients','Schedule'].map(label=>
            <button key={label} aria-pressed={section===label} className={'min-h-11 rounded-lg px-3 text-sm font-semibold '+(section===label?'bg-blue-800 text-white':'text-gray-800 hover:bg-gray-100')} onClick={()=>{setSection(label);search('')}}>{label}</button>
          )}
        </nav>
      </div>
      <p className="bg-slate-900 px-5 py-3 text-sm text-white">Read-only tour · Fictional practice on 12 April 2030. No live API, staff accounts or real records.</p>
    </header>
    <main>
      {section==='Dashboard' ? <DashboardView clinicName="Example practice" summary={summary} activity={activity}/> :
        <div className="space-y-5 p-5">
          <h1 className="text-2xl font-bold">{section}</h1>
          <label className="block font-medium">Search by pet or species
            <input type="search" value={query} onChange={e=>search(e.target.value)} className="mt-2 block min-h-11 w-full max-w-sm rounded-md border border-gray-400 px-3" placeholder="Try Pip or rabbit" />
          </label>
          <p role="status">{filtered.length ? filtered.length + (filtered.length === 1 ? ' match' : ' matches') : 'No matching pets. Try another name.'}</p>
          <ul className="divide-y rounded-xl border bg-white">
            {filtered.map(pet=>{
              const visit=visits.find(v=>typeof v.patientId!=='string' && v.patientId._id===pet._id)!
              return <li key={pet._id} className="grid items-center gap-2 p-5 sm:grid-cols-3">
                <div><h2 className="font-bold">{pet.name}</h2><p className="text-gray-600">{pet.species} · {pet.age}</p></div>
                <span>{section==='Schedule'?visit.startTime+' – '+visit.endTime:String(pet.customerId)}</span>
                <span className="font-medium text-blue-900">{visit.appointmentType}</span>
              </li>
            })}
          </ul>
        </div>
      }
    </main>
  </div>
}
createRoot(document.getElementById('root')!).render(<Preview/>)
