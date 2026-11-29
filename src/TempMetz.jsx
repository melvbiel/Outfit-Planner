import React, { useState, useEffect } from "react";

const start = 0;
const end = 24;

export default async function TempMetz(start, end, city, dayIndex){
    const daystart = dayIndex * 24 + start
    const dayend = dayIndex * 24 +end
    const coords = {
    Metz: 'latitude=49.1191&longitude=6.1727',
    Nancy: 'latitude=48.6844&longitude=6.185',
    Foetz: 'latitude=49.5294&longitude=6.0108',
  };
    const reponse = await fetch(`https://api.open-meteo.com/v1/forecast?${coords[city]}&hourly=temperature_2m,rain,apparent_temperature`);
    const json = await reponse.json();
    const times = json.hourly.time; 
    const temps = json.hourly.temperature_2m; 

    const table=[];
    for(let i = daystart; i <= dayend; i++){
        table.push(`${times[i]} : ${temps[i]}`); 
    }   
    return table
}