"""Tabela do ARSENAL (v85): arquivo do pacote → id do jogo, nome, classe, preço (moedas, gemas). Usada por gerar_arsenal.py e icones_armas.py.
Ordem = da mais barata para a mais cara dentro de cada classe. As 6 armas que já eram GLB (AK-47, M4A1, MP5, SCAR, 870, M1911) NÃO entram aqui;
AWM, Dragunov e M249 mantêm o id/números antigos e só ganham o modelo novo (campo UPGRADE)."""
# (arquivo, id, nome, classe, moedas, gemas)   classes: pistola revolver smg fuzil battle lmg shotgun sniper dmr
NOVAS = [
 ('Makarov_PM','makarov','MAKAROV PM','pistola',1500,0),
 ('CZ_75','cz75','CZ 75','pistola',2000,0),
 ('Glock_17','glock17','GLOCK 17','pistola',2500,0),
 ('Beretta_92FS','beretta92','BERETTA 92FS','pistola',3000,0),
 ('SIG_Sauer_P226','p226','SIG P226','pistola',3500,0),
 ('FN_Five_seveN','fiveseven','FIVE-SEVEN','pistola',5000,0),
 ('Colt_Python','python','COLT PYTHON','revolver',6000,0),
 ('Smith_Wesson_Model_29','sw29','S&W MODEL 29','revolver',7000,0),
 ('Desert_Eagle_50_AE','deagle','DESERT EAGLE','pistola',9000,10),
 ('Ingram_MAC_10','mac10','MAC-10','smg',3500,0),
 ('Skoda_Skorpion_vz_61','skorpion','SKORPION','smg',4000,0),
 ('IMI_Uzi','uzi','UZI','smg',5000,0),
 ('PPSh_41','ppsh41','PPSH-41','smg',6000,0),
 ('Thompson_M1A1','thompson','THOMPSON','smg',7000,0),
 ('KRISS_Vector','kriss','KRISS VECTOR','smg',12000,10),
 ('Heckler_Koch_MP7A1','mp7','MP7','smg',12000,10),
 ('FN_P90','p90','FN P90','smg',15000,15),
 ('Mossberg_500','mossberg500','MOSSBERG 500','shotgun',4500,0),
 ('Franchi_SPAS_12','spas12','SPAS-12','shotgun',8000,0),
 ('Kel_Tec_KSG','ksg','KEL-TEC KSG','shotgun',9000,0),
 ('Benelli_M4_Super_90','benellim4','BENELLI M4','shotgun',11000,8),
 ('AA_12','aa12','AA-12','shotgun',20000,25),
 ('AK_74','ak74','AK-74','fuzil',6500,0),
 ('Colt_M16A4','m16a4','M16A4','fuzil',7500,0),
 ('Heckler_Koch_G36C','g36c','G36C','fuzil',8000,0),
 ('FAMAS_F1','famas','FAMAS F1','fuzil',9000,0),
 ('Steyr_AUG_A1','aug','STEYR AUG','fuzil',11000,10),
 ('IWI_Tavor_TAR_21','tavor','TAVOR TAR-21','fuzil',11000,10),
 ('Heckler_Koch_HK416','hk416','HK416','fuzil',14000,12),
 ('FN_FAL','fal','FN FAL','battle',10000,0),
 ('Heckler_Koch_G3A3','g3','HK G3A3','battle',10000,0),
 ('Mosin_Nagant_M91_30','mosin','MOSIN NAGANT','sniper',6000,0),
 ('Mauser_Karabiner_98k','kar98k','KARABINER 98K','sniper',7500,0),
 ('M1_Garand','garand','M1 GARAND','dmr',8500,0),
 ('M14','m14','M14','dmr',11000,8),
 ('Remington_M24_SWS','m24','REMINGTON M24','sniper',15000,12),
 ('Barrett_M82A1','barrett','BARRETT M82','sniper',40000,50),
 ('RPK','rpk','RPK','lmg',14000,0),
 ('MG_42','mg42','MG 42','lmg',19000,16),
 ('M60','m60','M60','lmg',20000,18),
 ('PKM','pkm','PKM','lmg',21000,20),
]
# modelo novo para armas que já existiam (mesmo id, mesmos números; preço novo)
UPGRADE = {'Accuracy_International_AWM':('awm',22000,20),'Dragunov_SVD':('dragunov',14000,10),'FN_Minimi_M249_SAW':('m249',18000,15)}
# preços das armas antigas (sem arquivo novo)
REPRECO = {'peacemaker':(5000,0),'espingarda':(3500,0),'mp5':(6500,0),'ak47':(5000,0),'scar':(14000,10),'rpg7':(25000,25)}

# v85b: as 6 armas que já eram GLB também passam a usar o modelo NOVO do pacote (mesmo id, mesmos números de jogo): arquivo -> (id, classe)
SUBST = {'AK_47':('ak47','fuzil'),'Colt_M4A1':('m4a1','fuzil'),'Heckler_Koch_MP5A3':('mp5','smg'),'FN_SCAR_H':('scar','battle'),'Remington_870':('remington870','shotgun'),'Colt_M1911A1':('m1911','pistola')}
