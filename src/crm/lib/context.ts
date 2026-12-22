import { createContext, useContext } from "react";
export const CrmContext = createContext<any>(null);
export const useCrm = () => useContext(CrmContext);
