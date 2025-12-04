
/* eslint-disable import/no-extraneous-dependencies */
const gulp = require('gulp');
const sass = require('gulp-sass')(require('sass'));
const cleanCSS = require('gulp-clean-css');
const rename = require('gulp-rename');
const sourcemaps = require('gulp-sourcemaps');
const terser = require('gulp-terser');
// imagemin é ESM; vamos carregar dinamicamente dentro da task
const browserSync = require('browser-sync').create();
// del v7/v8: usa deleteAsync (não existe mais função default)
const { deleteAsync } = require('del');

const paths = {
  html: 'index.html',                 // seu HTML raiz
  scssEntry: 'src/scss/main.scss',
  scssWatch: 'src/scss/**/*.scss',
  js: 'src/js/**/*.js',               // se não tiver JS, mantém allowEmpty: true
  images: 'images/**/*',              // imagens fora de src
  dist: 'dist',
};

// Limpa dist
function clean() {
  return deleteAsync([paths.dist]);
}

// Estilos (gera em dist/css + sourcemaps)
function styles() {
  return gulp
    .src(paths.scssEntry, { allowEmpty: true })
    .pipe(sourcemaps.init())
    .pipe(sass({ outputStyle: 'expanded' }).on('error', sass.logError))
    .pipe(cleanCSS({ level: 2 }))
    .pipe(rename({ basename: 'main', suffix: '.min' }))
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest(`${paths.dist}/css`))
    .pipe(browserSync.stream());
}

// Scripts (gera em dist/js)
function scripts() {
  return gulp
    .src(paths.js, { allowEmpty: true })
    .pipe(sourcemaps.init())
    .pipe(terser())
    .pipe(rename({ basename: 'main', suffix: '.min' }))
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest(`${paths.dist}/js`))
    .pipe(browserSync.stream());
}

// Imagens (carrega imagemin via import dinâmico — compatível com ESM)
async function images() {
  const imagemin = (await import('gulp-imagemin')).default;
  const mozjpeg = (await import('imagemin-mozjpeg')).default;
  const optipng = (await import('imagemin-optipng')).default;
  const svgo = (await import('imagemin-svgo')).default;

  return gulp
    .src(paths.images, { allowEmpty: true })
    .pipe(
      imagemin([
        mozjpeg({ quality: 82, progressive: true }),
        optipng({ optimizationLevel: 5 }),
        svgo(),
      ])
    )
    .pipe(gulp.dest(`${paths.dist}/images`));
}

// Copia HTML para dist
function html() {
  return gulp
    .src(paths.html, { allowEmpty: true })
    .pipe(gulp.dest(paths.dist));
}

// Servidor — recomendo servir dist (o que vai pra produção)
function serve() {
  browserSync.init({
    server: { baseDir: paths.dist },
    open: false,
    notify: false,
  });

  // Observa e reconstrói
  gulp.watch(paths.scssWatch, styles);
  gulp.watch(paths.js, scripts);
  gulp.watch(paths.images, images).on('change', browserSync.reload);
  gulp.watch(paths.html, html).on('change', browserSync.reload);
}

const build = gulp.series(clean, gulp.parallel(styles, scripts, images, html));

exports.clean = clean;
exports.styles = styles;
exports.scripts = scripts;
exports.images = images;
exports.html = html;
exports.build = build;
exports.serve = gulp.series(build, serve);
// Def// Defina default POR ÚLTIMO, apontando pro serve (dev)
