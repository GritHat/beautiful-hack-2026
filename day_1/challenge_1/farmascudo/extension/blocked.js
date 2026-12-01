document.getElementById('back').onclick = () => history.length > 2 ? history.go(-2) : window.close();
