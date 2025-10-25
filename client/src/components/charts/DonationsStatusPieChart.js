import React from 'react';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const DonationsStatusPieChart = ({ chartData }) => {
  const data = {
    labels: Object.keys(chartData),
    datasets: [
      {
        label: '# of Donations',
        data: Object.values(chartData),
        backgroundColor: [
          'rgba(54, 162, 235, 0.8)',  // Blue for Uploaded
          'rgba(255, 206, 86, 0.8)',  // Yellow for Claimed
          'rgba(75, 192, 192, 0.8)',   // Green for Delivered
          'rgba(153, 102, 255, 0.8)', // Purple for On The Way
          'rgba(255, 159, 64, 0.8)',  // Orange for Accepted
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
          'rgba(255, 159, 64, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Donations by Status',
        font: { size: 18 }
      },
    },
  };

  return <Pie data={data} options={options} />;
};

export default DonationsStatusPieChart;