# Version 3: slower, five chapters. (first beat, clip, source frame, zoom from, zoom to, centre x, centre y, label, colour, icon, callouts, zoom-in cut)
# callouts: (kind, first s, last s, text): kind 'j' your jet, 'b' boss, or an enemy type
S=[
(0,'ironclaw',8,1.0,1.04,.5,.45,'','C',None,[],0),          # opens on the fight itself: the first frame is the thumbnail
(4,'hero',0,1.0,1.06,.5,.5,'KS-9 KESTREL','C',None,[],0),
(9,'ship1',4,1.0,1.05,.5,.5,'FLY LOW, FLY FAST','C',None,[('j',.15,1.6,'YOU')],1),
(14,'gates',2,1.0,1.04,.5,.5,'NEON CANYONS','C',None,[],1),
(22,'sea',4,1.0,1.04,.5,.5,'OPEN SEA','C',None,[],0),
(28,'cityrun',4,1.0,1.04,.5,.5,'NEON CITY','C',None,[],0),
(34,'bridge',8,1.0,1.04,.45,.55,'BLOW THE BRIDGES','C',None,[],0),
(38,'drones',6,1.0,1.04,.5,.5,'DRONE SWARMS','M',None,[],1),
(42,'boats',2,1.0,1.04,.5,.5,'GUNBOATS','M',None,[],0),
(46,'train',4,1.0,1.06,.5,.5,'ARMOURED TRAINS','M',None,[],0),
(54,'missile',4,1.0,1.04,.5,.5,'HOMING MISSILES','M',None,[],0),
(58,'laser',3,1.0,1.04,.5,.5,'LASER TOWERS','M',None,[],0),
(62,'shieldwing',2,1.0,1.04,.45,.55,'SHIELD + WINGMEN','A',('shield','wing'),[],1),
(66,'spread',10,1.0,1.04,.45,.55,'SPREAD SHOT','A',('spread',),[],0),
(70,'slow',0,1.0,1.04,.45,.55,'SLOW-MO','A',('slow',),[],0),
(74,'clus',2,1.0,1.04,.5,.55,'CLUSTER BOMBS','A',('clus',),[],0),
(78,'levi',4,1.0,1.04,.5,.5,'LEVIATHAN','M',None,[],1),
(82,'maulr',4,1.0,1.05,.5,.5,'MAULER','M',None,[],0),
(87,'hive',2,1.0,1.05,.5,.5,'THE HIVE','M',None,[],0),
(92,'jug',4,1.0,1.05,.5,.5,'JUGGERNAUT','M',None,[],0),
(97,'jugX',6,1.75,1.85,.42,.45,'JUGGERNAUT DOWN','M',None,[],0),
(102,'nuke',5,1.0,1.03,.5,.5,'DROP THE NUKE','S',('nuke',),[],1),
]
END=112;NB=126
CH=[(4,9,'YOUR SHIP','C'),(14,38,'TERRAIN','C'),(38,62,'ENEMIES','M'),(62,78,'POWER-UPS','A'),(78,102,'8 BOSSES','M')]
