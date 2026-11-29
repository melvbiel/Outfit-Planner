import * as React from 'react';
import Box from '@mui/material/Box';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';


export default function SelectVille({ selectedCity, setSelectedCity }) {
  const handleChange = (event) => {
    setSelectedCity(event.target.value);
  };

  return (
    <Box sx={{ minWidth: 120 }}>
      <FormControl fullWidth>
        <InputLabel id="city-select-label">Ville</InputLabel>
        <Select
          labelId="city-select-label"
          id="city-select"
          value={selectedCity}
          label="Ville"
          onChange={handleChange}
        >
          <MenuItem value={'Metz'}>Metz</MenuItem>
          <MenuItem value={'Nancy'}>Nancy</MenuItem>
          <MenuItem value={'Foetz'}>Foetz</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
}