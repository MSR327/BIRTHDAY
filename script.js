document.addEventListener('DOMContentLoaded', function () {
 
  const countDownDate = new Date("Dec 18, 2024 00:00:00").getTime();

  const x = setInterval(function () {
    const now = new Date().getTime();
    const distance = countDownDate - now;
    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);
    document.getElementById("countdown").innerHTML = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    if (distance < 0) {
      clearInterval(x);
      document.getElementById("countdown").innerHTML = "Happy Birthday!";
    }
  }, 1000);
});
window.onmousemove=e=>{
  e.clientX;
}
const track =document.getElementById("img-box");
window.onmousedown =e=>{
  track.dataset.mouseDownAt=e.clientX
}
window.onmousemove=e=>{
  if(track.dataset.mouseDownAt=="0")return;
  const mousedelta = parseFloat(track.dataset.mouseDownAt)-e.clientX,
  maxdelta=window.innerWidth /2;
  const percentage=(mousedelta/maxdelta)*-100;
  nextPercentage = parseFloat(track.dataset.PrevPercentage)+percentage;
  track.style.transform = `translate(${percentage}%,-50%)`;
}