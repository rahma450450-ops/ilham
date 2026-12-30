"""Kemas addon jadi dist/Senso_Sulsel_1.26.mcaddon"""
import zipfile,os
H=os.path.dirname(os.path.abspath(__file__)); A=f'{H}/../../addon'; O=f'{H}/../../dist/Senso_Sulsel_1.26.mcaddon'
with zipfile.ZipFile(O,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in('Senso_BP','Senso_RP'):
        for r,_,fs in sorted(os.walk(f'{A}/{p}')):
            for f in sorted(fs): z.write(f'{r}/{f}',os.path.relpath(f'{r}/{f}',A))
print(os.path.getsize(O)//1024,'KB')
