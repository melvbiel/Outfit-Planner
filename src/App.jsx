import { useState } from 'react';
import DisplayTemp from "./DisplayTemp";
import RangeSlider from './Slider.jsx';
import BasicSelect from './SelectVille.jsx'
import ArrowDate from './ArrowDate.jsx'
import BasicBreadcrumbs from './nav.jsx'



export default function Accueil(){

  const [hoursRange, setHoursRange] = useState([5, 18]);
  const [selectedCity, setSelectedCity] = useState('Metz');
  const [dayIndex, setDayIndex] = useState(0);

  return (
    <div>
      <BasicBreadcrumbs/>
      <BasicSelect selectedCity={selectedCity} setSelectedCity={setSelectedCity} />
      <ArrowDate onChange={setDayIndex} />
      <RangeSlider value={hoursRange} onChange={setHoursRange}/>
      <h1>Température à {selectedCity}:</h1>
      <DisplayTemp hoursRange={hoursRange} city={selectedCity} dayIndex={dayIndex}/>
    </div>
  )
}
