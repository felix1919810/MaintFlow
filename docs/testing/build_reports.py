"""Generate editable, unsigned test plans. No observations or evidence are invented."""
from pathlib import Path
import json
from docx import Document
from docx.shared import Inches, Pt
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
BASE=Path(__file__).resolve().parent
CASES=json.loads((BASE/'cases.json').read_text(encoding='utf-8'))
def generate(prefix,title,name):
 d=Document();sec=d.sections[0];sec.page_width=Inches(11);sec.page_height=Inches(8.5)
 sec.top_margin=sec.bottom_margin=Inches(.55);sec.left_margin=sec.right_margin=Inches(.6)
 for sty in ['Normal','Title','Heading 1','Heading 2']:
  st=d.styles[sty];st.font.name='Times New Roman';st.font.size=Pt(12)
  st.font.color.rgb=__import__('docx').shared.RGBColor(0,0,0)
  st.element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'Noto Sans CJK SC')
  st.paragraph_format.space_after=Pt(6)
  st.paragraph_format.line_spacing=1.1
 d.styles['Caption'].font.color.rgb=__import__('docx').shared.RGBColor(0,0,0)
 d.styles['Caption'].font.size=Pt(10)
 d.styles['Title'].font.size=Pt(18);d.styles['Heading 1'].font.size=Pt(15)
 d.add_heading(title+'（待本人实测填写）',0)
 d.add_paragraph('依据2026-12-10任务书编制的可填写模板。操作和预期是测试计划；实际结果、通过判断、截图、测试日期和签名均须本人完成。本模板不是已执行报告。')
 info=d.add_table(rows=0,cols=2);info.style='Table Grid'
 for label,val in [('作者/测试人姓名与学号','待本人填写，不预填记忆身份'),('被测人姓名（互测）','待老师配对后填写' if prefix=='M' else '本人'),('项目名称/选题','MaintFlow设备点检与维修协同' if prefix=='S' else '待确认对方项目'),('仓库地址','https://github.com/felix1919810/MaintFlow' if prefix=='S' else '待复制1210最新地址'),('部署地址与当天可达性','尚无已验证公网部署；本人实测记录' if prefix=='S' else '待实测'),('环境/版本/模型','操作系统、浏览器、Node及模型名待本人填写'),('测试日期与代码版本','YYYY-MM-DD；记录实际提交SHA')]:
  c=info.add_row().cells;c[0].text=label;c[1].text=val
 d.add_paragraph('每个方面至少2条；两份合计至少32条。截图直接嵌入对应行，失败也保留截图；缺图标未见证据。此模板按4条一页留有扩展空间，插图后允许行和页自动增高。')
 selected=[x for x in CASES if x['id'].startswith(prefix)]
 for start in range(0,16,4):
  d.add_page_break();d.add_heading(f'八方面测试记录 {start+1}—{start+4}',1)
  table=d.add_table(rows=1,cols=7);table.style='Table Grid';table.autofit=False
  headers=['编号','测试方面','计划操作（执行后核实）','预期结果','实际结果','通过?','证据截图（本人插入）']
  widths=[.45,.8,2.15,1.6,1.3,.6,2.9]
  for col,width in zip(table.columns,widths):col.width=Inches(width)
  for cell,text,width in zip(table.rows[0].cells,headers,widths):cell.text=text;cell.width=Inches(width)
  repeat=OxmlElement('w:tblHeader');table.rows[0]._tr.get_or_add_trPr().append(repeat)
  for x in selected[start:start+4]:
   row=table.add_row();row.height=Inches(.85)
   for cell,text,width in zip(row.cells,[x['id'],x['aspect'],x['operation'],x['expected'],x['actual'],x['result'],x['evidence']],widths):
    cell.width=Inches(width);cell.text=text
  for row in table.rows:
   for cell in row.cells:
    for para in cell.paragraphs:
     para.paragraph_format.space_after=Pt(3)
     para.paragraph_format.line_spacing=1.0
     for run in para.runs:run.font.size=Pt(10)
  d.add_paragraph('截图下标注用例ID及证明内容。实模需要模型结果与调用日志同框；规则拒答、替身测试不得作为实模成功。',style='Caption')
 d.add_page_break();d.add_heading('缺陷清单与本人结论',1)
 tab=d.add_table(rows=1,cols=6);tab.style='Table Grid'
 for c,t in zip(tab.rows[0].cells,['编号/严重程度','问题描述','复现步骤','证据截图','处理情况/建议','复测结果']):c.text=t
 for _ in range(2):
  row=tab.add_row();row.height=Inches(.6)
  for c in row.cells:c.text='待本人记录'
 d.add_paragraph('缺陷严重程度：严重（核心功能不可用）/一般（影响功能体验）/轻微（不影响使用）。未发现问题也须实测后本人说明，不能预填“无缺陷”。')
 for line in ['结论：待本人选择 通过 / 有条件通过 / 不通过','作为第一次使用的用户能否用起来（互测）：能 / 基本能 / 不能','最值得改进的1—3点：待本人填写','已知局限：待本人根据实测确认；参考自动化辅助记录，不可照抄为本人结果']:
  d.add_paragraph(line)
 d.add_page_break();d.add_heading('审核确认表',1)
 audit=d.add_table(rows=0,cols=2);audit.style='Table Grid'
 for label,value in [('报告类型',title),('作者/测试人手写签名',''),('被测人确认手写签名（互测必填）',''),('审核结论','待真人选择：通过 / 退回修改'),('审核日期','YYYY-MM-DD'),('老师抽查/退回修改记录','留待教师审核')]:
  r=audit.add_row();r.cells[0].text=label;r.cells[1].text=value
  if '签名' in label:r.height=Inches(.62)
 footer=sec.footer.paragraphs[0];footer.text='MaintFlow 测试报告模板，待本人实测与签字   '
 field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
 out=BASE/'generated';out.mkdir(exist_ok=True);dest=out/name;d.save(dest);print(dest)
if __name__=='__main__':
 generate('S','自测报告','自测报告_学号_姓名_待填写.docx')
 generate('M','互测报告','互测报告_我的学号_姓名_被测人姓名_待填写.docx')
