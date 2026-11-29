import { useState } from "react";
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';

export default function ArrowDate({ onChange }) {
    const [dayIndex, setDayIndex] = useState(0);
    
    const updateDay = (newIndex) => {
    setDayIndex(newIndex);
    onChange(newIndex);
  };

  const currentDate = new Date();
  currentDate.setDate(currentDate.getDate() + dayIndex);
  const formattedDate = currentDate.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
    return(
        <div style={{
            display: "flex"}}>
            <ArrowBackIosNewIcon onClick={() => updateDay(dayIndex - 1)} style={{ cursor: "pointer" }} />
            <p>{formattedDate}</p>
            <ArrowForwardIosIcon onClick={() => updateDay(dayIndex + 1)} style={{ cursor: "pointer" }} />
        </div>
    )
}