# Version 3: slower, five chapters. (first beat, clip, source frame, zoom from, zoom to, centre x, centre y, label, colour, icon, callouts, zoom-in cut)
# callouts: (kind, first s, last s, text): kind 'j' your jet, 'b' boss, or an enemy type
S=[
(0,'ironclaw',8,1.0,1.04,.5,.45,'','C',None,[],0),          # opens on the fight itself: the first frame is the thumbnail
(4,'ship1',4,1.0,1.05,.5,.5,'KS-9 KESTREL','C',None,[('j',.3,2.0,'YOU')],1),
(10,'gates',2,1.0,1.04,.5,.5,'NEON CANYONS','C',None,[],1),
(18,'sea',4,1.0,1.04,.5,.5,'OPEN SEA','C',None,[],0),
(24,'cityrun',4,1.0,1.04,.5,.5,'NEON CITY','C',None,[],0),
(30,'bridge',8,1.0,1.04,.45,.55,'BLOW THE BRIDGES','C',None,[],0),
(34,'drones',6,1.0,1.04,.5,.5,'DRONE SWARMS','M',None,[],1),
(38,'boats',2,1.0,1.04,.5,.5,'GUNBOATS','M',None,[],0),
(42,'train',4,1.0,1.06,.5,.5,'ARMOURED TRAINS','M',None,[],0),
(50,'missile',4,1.0,1.04,.5,.5,'HOMING MISSILES','M',None,[],0),
(54,'laser',3,1.0,1.04,.5,.5,'LASER TOWERS','M',None,[],0),
(58,'shieldwing',2,1.0,1.04,.45,.55,'SHIELD + WINGMEN','A',('shield','wing'),[],1),
(62,'spread',10,1.0,1.04,.45,.55,'SPREAD SHOT','A',('spread',),[],0),
(66,'slow',0,1.0,1.04,.45,.55,'SLOW-MO','A',('slow',),[],0),
(70,'clus',2,1.0,1.04,.5,.55,'CLUSTER BOMBS','A',('clus',),[],0),
(74,'levi',4,1.0,1.04,.5,.5,'LEVIATHAN','M',None,[],1),
(78,'maulr',4,1.0,1.05,.5,.5,'MAULER','M',None,[],0),
(83,'hive',2,1.0,1.05,.5,.5,'THE HIVE','M',None,[],0),
(88,'jug',4,1.0,1.05,.5,.5,'JUGGERNAUT','M',None,[],0),
(93,'jugX',6,1.75,1.85,.42,.45,'JUGGERNAUT DOWN','M',None,[],0),
(98,'nuke',5,1.0,1.03,.5,.5,'DROP THE NUKE','S',('nuke',),[],1),
]
END=108;NB=122;M0=4   # M0: beats skipped at the start of the music
CH=[(4,10,'YOUR SHIP','C'),(10,34,'TERRAIN','C'),(34,58,'ENEMIES','M'),(58,74,'POWER-UPS','A'),(74,98,'8 BOSSES','M')]
