import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import FundList from "./FundList";
import ChartPage from "./ChartPage";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<FundList />} />
        <Route path="/chart/:schemeCode" element={<ChartPage />} />
      </Routes>
    </Router>
  );
}
