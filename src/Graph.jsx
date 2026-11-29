import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

export default function MyChart({ heures, valeurs }) {
  const chartRef = useRef(null);

  useEffect(() => {
    const chartInstance = echarts.init(chartRef.current);

    const option = {
      xAxis: {
        type: "category",
        data: heures,
      },
      yAxis: {
        type: "value",
      },
      series: [
        {
          data: valeurs,
          type: "line",
          smooth: true,
          areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: "orange" },   // haut = température élevée
        { offset: 1, color: "blue" }      // bas = température basse
      ])
    }
  }
],
    };

    chartInstance.setOption(option);

    return () => {
      chartInstance.dispose();
    };
  }, [heures, valeurs]);

  return (
    <div
      ref={chartRef}
      style={{ width: "100%", height: "400px" }}
    />
  );
}
