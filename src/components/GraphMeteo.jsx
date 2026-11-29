import { useEffect, useRef } from 'react';
import { useTheme } from '@mui/material/styles';
// Import à la carte : seulement ce que le graphe utilise (environ 400 Ko de moins dans le bundle).
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  TooltipComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  TooltipComponent,
  CanvasRenderer,
]);

const COULEURS_ETAPES = ['rgba(100,149,237,0.10)', 'rgba(255,165,0,0.10)'];

/** Bandes de fond, une par étape, avec le nom du lieu. */
function bandesEtapes(lignes) {
  const bandes = [];
  for (const l of lignes) {
    const derniere = bandes.at(-1);
    if (l.etape && derniere?.id === l.etape.id) derniere.fin = l.heure;
    else if (l.etape) bandes.push({ id: l.etape.id, nom: l.etape.lieu.nom, debut: l.heure, fin: l.heure });
  }
  return bandes.map((b, i) => {
    // Si l'étape suivante commence juste après, la bande va jusqu'à elle (pas de trou entre les deux).
    const suivante = bandes[i + 1];
    const fin = suivante && suivante.debut === b.fin + 1 ? suivante.debut : b.fin;
    return [
      {
        name: b.nom,
        xAxis: `${b.debut}h`,
        itemStyle: { color: COULEURS_ETAPES[i % COULEURS_ETAPES.length] },
      },
      { xAxis: `${fin}h` },
    ];
  });
}

function formatterInfobulle(lignes) {
  return (params) => {
    const ligne = lignes[params[0].dataIndex];
    const titre = `<b>${ligne.heure}h</b>${ligne.etape ? ` · ${ligne.etape.lieu.nom}` : ''}`;
    const details = params
      .filter((p) => p.value != null)
      .map((p) => `${p.marker}${p.seriesName} : <b>${p.value} ${p.seriesName === 'Pluie' ? 'mm' : '°C'}</b>`);
    if (ligne.probaPluie != null) details.push(`Risque de pluie : <b>${ligne.probaPluie} %</b>`);
    if (ligne.vent != null) details.push(`Vent : <b>${Math.round(ligne.vent)} km/h</b>`);
    return [titre, ...details].join('<br/>');
  };
}

export default function GraphMeteo({ lignes }) {
  const conteneur = useRef(null);
  const graphe = useRef(null);
  const theme = useTheme();

  // Création unique du graphe + redimensionnement avec la fenêtre.
  useEffect(() => {
    const instance = echarts.init(conteneur.current);
    graphe.current = instance;
    const observateur = new ResizeObserver(() => instance.resize());
    observateur.observe(conteneur.current);
    return () => {
      observateur.disconnect();
      instance.dispose();
    };
  }, []);

  // Mise à jour des données sans recréer le graphe.
  useEffect(() => {
    const texte = theme.palette.text.secondary;
    graphe.current.setOption(
      {
        textStyle: { color: texte },
        tooltip: { trigger: 'axis', formatter: formatterInfobulle(lignes) },
        legend: { data: ['Température', 'Ressenti', 'Pluie'], bottom: 0, textStyle: { color: texte } },
        grid: { left: 45, right: 45, top: 50, bottom: 60 },
        xAxis: { type: 'category', data: lignes.map((l) => `${l.heure}h`) },
        yAxis: [
          { type: 'value', name: '°C', scale: true, splitLine: { lineStyle: { opacity: 0.2 } } },
          {
            type: 'value',
            name: 'mm',
            min: 0,
            max: (v) => Math.max(2, Math.ceil(v.max)),
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: 'Température',
            type: 'line',
            smooth: true,
            data: lignes.map((l) => l.temp),
            itemStyle: { color: 'orange' },
            areaStyle: {
              opacity: 0.35,
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'orange' }, // haut = température élevée
                { offset: 1, color: 'blue' }, // bas = température basse
              ]),
            },
            markArea: { silent: true, label: { color: texte }, data: bandesEtapes(lignes) },
          },
          {
            name: 'Ressenti',
            type: 'line',
            smooth: true,
            data: lignes.map((l) => l.ressenti),
            itemStyle: { color: '#64b5f6' },
            lineStyle: { type: 'dashed' },
          },
          {
            name: 'Pluie',
            type: 'bar',
            yAxisIndex: 1,
            barWidth: '40%',
            data: lignes.map((l) => l.pluie),
            itemStyle: { color: 'rgba(33,150,243,0.6)' },
          },
        ],
      },
      { notMerge: true },
    );
  }, [lignes, theme]);

  return <div ref={conteneur} style={{ width: '100%', height: 400 }} />;
}
