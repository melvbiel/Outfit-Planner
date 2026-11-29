import { Outlet } from "react-router";
import BasicBreadcrumbs from "./nav";
import Button from '@mui/material/Button';
import BasicModal from "./ModalVetements";

export default function Dashboard() {
  return (
    <div>
      <BasicBreadcrumbs/>
      <h1>Mes tenues</h1>
      <BasicModal/>
      <Outlet />
    </div>
  );
}