/* لو السكربت الرئيسي وقع لأي سبب، الغلاف يفتح برضه */
if(!window.__amalReady){
  var gateBtn = document.getElementById("openBtn");
  if(gateBtn) gateBtn.addEventListener("click", function(){
    var sheet = document.querySelector(".sheet");
    if(sheet){
      sheet.style.transition = "transform .9s ease";
      sheet.style.transformOrigin = "100% 50%";
      sheet.style.transform = "rotateY(180deg)";
    }
  });
}
