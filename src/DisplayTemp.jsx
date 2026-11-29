import { useState, useEffect } from 'react';
import TempMetz from './TempMetz.jsx';
import * as echarts from 'echarts';
import MyChart from "./Graph.jsx";

export default function DisplayTemp({ hoursRange, city, dayIndex }) {
    const [temps, setTemps] = useState([]);

    useEffect(() => {
        async function fetchTemps() {
            if (!city) return; 
            try {
                const table = await TempMetz(hoursRange[0], hoursRange[1], city, dayIndex);
                setTemps(table);
            } catch (err) {
                console.error("Erreur fetch météo :", err);
                setTemps([]); 
            }
        }
        fetchTemps();
    }, [hoursRange, city, dayIndex]);

const heures = temps.map(ligne => {
  const [datetime] = ligne.split(" : ");
  const heure = datetime.split("T")[1];
  return heure;
});    
const valeurs = temps.map(ligne => Number(ligne.split(" : ")[1]));

    return (
        <>
            <MyChart heures={heures} valeurs={valeurs}/>
        </>
    );
}