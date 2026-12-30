"""Kemas addon jadi dist/Excavator_EX200_1.26.mcaddon"""
import zipfile,os
H=os.path.dirname(os.path.abspath(__file__)); A=f'{H}/../addon'; O=f'{H}/../dist/Excavator_EX200_1.26.mcaddon'
with zipfile.ZipFile(O,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in('Excavator_BP','Excavator_RP'):
        for r,_,fs in sorted(os.walk(f'{A}/{p}')):
            for f in sorted(fs): z.write(f'{r}/{f}',os.path.relpath(f'{r}/{f}',A))
print(os.path.getsize(O)//1024,'KB')
