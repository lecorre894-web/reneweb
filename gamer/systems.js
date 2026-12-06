(function(root){const systems=[
['atari2600','Atari 2600','1977','stella2014','.a26,.bin'],
['nes','NES / Famicom','1983','fceumm','.nes'],
['gb','Game Boy / Color','1989','gambatte','.gb,.gbc'],
['neogeo','Neo Geo AES / MVS','1990','fbneo','.zip'],
['snes','Super Nintendo','1990','snes9x','.sfc,.smc'],
['megadrive','Mega Drive / Genesis','1988','genesis_plus_gx','.md,.gen,.bin'],
['gba','Game Boy Advance','2001','mgba','.gba'],
['atari7800','Atari 7800','1986','prosystem','.a78,.bin'],
['lynx','Atari Lynx','1989','handy','.lnx'],
['ngp','Neo Geo Pocket / Color','1998','mednafen_ngp','.ngp,.ngc'],
['arcade','Arcade','1980+','fbneo','.zip'],
['c64','Commodore 64','1982','vice_x64sc','.d64,.t64,.prg'],
['psx','PlayStation','1994','pcsx_rearmed','.chd,.pbp,.bin'],
['amiga','Amiga','1985','puae','.adf,.hdf'],
['mastersystem','Master System / Game Gear','1985','genesis_plus_gx','.sms,.gg'],
['dos','PC DOS','1981+','dosbox_pure','.zip'],
['atari5200','Atari 5200','1982','a5200','.a52,.bin'],
['zxspectrum','ZX Spectrum','1982',null,'.tap,.tzx'],
['cpc','Amstrad CPC','1984',null,'.dsk'],
['atarist','Atari ST','1985',null,'.st,.msa'],
['msx','MSX','1983',null,'.rom,.dsk']
].map(([id,name,year,core,extensions])=>({id,name,year,core,extensions}));
if(typeof module==='object'&&module.exports)module.exports=systems;else root.RGSystems=systems})(globalThis);
