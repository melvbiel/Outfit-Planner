import * as React from 'react';
import Box from '@mui/material/Box';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';

export default function BasicSelect({type}) {
  const [age, setAge] = React.useState('');

  const handleChange = (event) => {
    setAge(event.target.value);
  };

  if(type == 'Haut')
  return (
    <Box sx={{ minWidth: 120 }}>
      <FormControl fullWidth>
        <InputLabel id="demo-simple-select-label">Haut</InputLabel>
        <Select
          labelId="demo-simple-select-label"
          id="demo-simple-select"
          value={age}
          label="Age"
          onChange={handleChange}
        >
          <MenuItem value={0.09}>T-shirt</MenuItem>
          <MenuItem value={0.20}>Chemise</MenuItem>
          <MenuItem value={0.36}>Pull</MenuItem>
          <MenuItem value={0.06}>Débardeur</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );

  if(type == 'Bas')
  return (
    <Box sx={{ minWidth: 120 }}>
      <FormControl fullWidth>
        <InputLabel id="demo-simple-select-label">Bas</InputLabel>
        <Select
          labelId="demo-simple-select-label"
          id="demo-simple-select"
          value={age}
          label="Age"
          onChange={handleChange}
        >
          <MenuItem value={0.30 }>Jean</MenuItem>
          <MenuItem value={0.25 }>Pantalon</MenuItem>
          <MenuItem value={0.08 }>Short</MenuItem>
          <MenuItem value={0.28 }>Cargo</MenuItem>
          <MenuItem value={0.22 }>Jogging</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
  
  if(type == 'Veste')
  return (
    <Box sx={{ minWidth: 120 }}>
      <FormControl fullWidth>
        <InputLabel id="demo-simple-select-label">Veste</InputLabel>
        <Select
          labelId="demo-simple-select-label"
          id="demo-simple-select"
          value={age}
          label="Age"
          onChange={handleChange}
        >
          <MenuItem value={0.35 }>Hoodie</MenuItem>
          <MenuItem value={0.70 }>Manteau</MenuItem>
          <MenuItem value={0.40 }>Gillet</MenuItem>
          <MenuItem value={0.90 }>Doudoune</MenuItem>
          <MenuItem value={0.50 }>Veste</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
}
