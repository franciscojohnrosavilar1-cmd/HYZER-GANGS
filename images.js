/* Emblemas originais (SVG) e importação da galeria */
HG.Images = {
  cores: ['#8b2cf5','#e5173f','#ff7a1a','#14c8b4','#2f8bff','#f2c316','#38c957','#ff3fb4'],
  formas: [
    '<path d="M50 10l34 12v26c0 22-14 34-34 42C30 82 16 70 16 48V22z"/>',
    '<circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="16" fill="#0a0710"/>',
    '<path d="M50 8l37 21v42L50 92 13 71V29z"/>',
    '<path d="M50 6l38 44-38 44-38-44z"/>',
    '<path d="M50 8l12 29 31 3-23 21 7 31-27-16-27 16 7-31L7 40l31-3z"/>',
    '<path d="M58 6L18 56h26l-6 38 44-54H54z"/>',
    '<path d="M50 10l42 76H8z"/>',
    '<path d="M10 30l20 18 20-32 20 32 20-18-8 50H18z"/>',
    '<path d="M50 8c22 22 34 36 34 52a34 34 0 01-68 0c0-16 12-30 34-52z"/>',
    '<path d="M38 10h24v28h28v24H62v28H38V62H10V38h28z"/>',
    '<path d="M62 8a44 44 0 100 84 36 36 0 010-84z"/>',
    '<path d="M10 20h80L50 52zM10 56h80L50 88z"/>'
  ],
  cor: function (i) { return this.cores[i % this.cores.length]; },
  svg: function (forma, cor) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="128" height="128">' +
      '<rect width="100" height="100" fill="#0a0710"/><g fill="' + this.cores[cor] + '">' + this.formas[forma] + '</g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  },
  gangue: function (i) { return this.svg((i * 5) % this.formas.length, i % this.cores.length); },
  pronta: function (n) { return this.svg(n, n % this.cores.length); },
  /* reduz a foto para 192x192 para caber no armazenamento */
  importar: function (arquivo, ok, erro) {
    if (!arquivo || !/^image\//.test(arquivo.type)) return erro('Escolha um arquivo de imagem.');
    var leitor = new FileReader();
    leitor.onerror = function () { erro('Não foi possível ler a imagem.'); };
    leitor.onload = function () {
      var img = new Image();
      img.onerror = function () { erro('Formato de imagem não suportado.'); };
      img.onload = function () {
        var cv = document.createElement('canvas');
        cv.width = cv.height = 192;
        var lado = Math.min(img.width, img.height);
        cv.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 192, 192);
        ok(cv.toDataURL('image/jpeg', 0.82));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  }
};
