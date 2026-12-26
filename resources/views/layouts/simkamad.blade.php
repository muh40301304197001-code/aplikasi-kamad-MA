<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0f766e">
  <title>{{ $title ?? 'SIMKAMAD' }}</title>
  <link rel="manifest" href="/manifest.json">
  <script type="module" src="/build/assets/app-CHHUt7aZ.js"></script>
</head>
<body>
  <header>
    <strong>SIMKAMAD</strong>
    <span id="simkamad-net-status" data-state="online">Memeriksa...</span>
  </header>
  <main>@yield('content')</main>
  <nav aria-label="Navigasi bawah">
    <a href="#dashboard">Dashboard</a>
    <a href="#akademik">Akademik</a>
    <a href="#administrasi">Administrasi</a>
    <a href="#laporan">Laporan</a>
    <a href="#menu">Menu</a>
  </nav>
</body>
</html>
