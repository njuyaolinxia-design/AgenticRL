// Each control changes one input of a complete Python example. Show a
// deterministic preview without downloading an interpreter on mobile.
export const notebook={
  ferry:{
    title:'把每一桨的奖励加起来',
    tip:'scores 是一路记下的分数。sum 把它们相加，print 把总分显示出来。试试碰壁一次再回到原地，最后都能靠岸，得分一样吗？',
    input:'试航路线',
    cases:[
      ['顺利靠岸',[0,1],'绕过礁石记 0 分，到岸记 1 分。两条记录组成一次完整的过江经历。'],
      ['碰壁后重试',[-1,0,1],'多了一次碰壁，扣掉 1 分。只存到岸那一桨，就会错过这次失误。'],
    ],
    run:scores=>({
      code:'scores = ['+scores.join(', ')+']\nprint(sum(scores))',
      output:scores.reduce((total,n)=>total+n,0),
    }),
  },
  mill:{
    title:'四行回信，够不够四趟？',
    tip:'编号写进一对花括号，重复编号只算一次。用应收的集合减去实收的集合，再用 sorted 把缺少的编号排好。试试换掉重复的那一行。',
    input:'收到的最后一行',
    cases:[
      ['又收到 4 号',4,'打印出的 [2] 是缺少的编号。再看 4 号的两份内容是否相同，冲突时要暂停核对。'],
      ['改收 2 号',2,'空名单 [] 表示编号已全。还要查每条记录实际使用的模型版本。'],
    ],
    run:n=>({
      code:'need = {1, 2, 3, 4}\ngot = {4, 1, 3, '+n+'}\nprint(sorted(need - got))',
      output:JSON.stringify([1,2,3,4].filter(id=>![4,1,3,n].includes(id))),
    }),
  },
  kiln:{
    title:'翻过一页，能少开几艘？',
    tip:'ceil 会把半页也按一整页计算。双斜杠 // 只取能完整放下的船数。把每艘的记录长度增加一格，比较剩下 24 页能同时服务几艘。',
    input:'每艘要记录的格数',
    cases:[
      ['32 格',32,'两页正好用满，24 页能给 12 艘船分配空间。'],
      ['33 格',33,'刚刚跨过页尾，每艘就多占一页。此时只能同时运行 8 艘。'],
      ['48 格',48,'第 3 页从几乎空白变成写满，但仍只占 3 页。总容量不变。'],
    ],
    run:n=>({
      code:'from math import ceil\nlength = '+n+'\npages = ceil(length / 16)\nprint(24 // pages)',
      output:Math.floor(24/Math.ceil(n/16)),
    }),
  },
  gate:{
    title:'从回信里筛出合格版本',
    tip:'expected 是这批要求的版本，actual 是实际用到的版本。两个等号 == 检查它们是否相同。这里采用严格同步规则。',
    input:'实际版本',
    cases:[
      ['v7',7,'False 表示这条回信不符合 v8 的要求。先隔离，再查有没有用 v8 做出的原件。'],
      ['v8',8,'True 表示版本检查通过。不管回信到得早还是晚，这项检查都看实际使用的版本。'],
      ['v9',9,'这是更新的一版，也不满足本批约定。只能按训练系统事先规定的版本规则验收。'],
    ],
    run:n=>({
      code:'expected = 8\nactual = '+n+'\nprint(actual == expected)',
      output:n===8?'True':'False',
    }),
  },
  lake:{
    title:'改一份分数，其他人也会受影响吗？',
    tip:'回看灵狐第一组的四份答案。甲乙丙各得 1 分。先用丁卷补判后的成绩计算，再模拟把它的超时误填成零。len 统计份数。',
    input:'丁卷的分数',
    cases:[
      ['补判得 1 分',1,'四份都是 1 分，甲卷正好等于平均分。四份都已判完，才能据此比较。'],
      ['误填成 0 分',0,'甲卷一个字都没变，差距却从 0 增至 0.25。缺分时应该等补判，不能用这个模拟值训练。'],
    ],
    run:n=>({
      code:'scores = [1, 1, 1, '+n+']\nmean = sum(scores) / len(scores)\nprint(1 - mean)',
      output:n?'0.0':'0.25',
    }),
  },
  bamboo:{
    title:'超时后先查外部回执',
    tip:'book 按操作编号保存成功回执。get 查一个编号，没有成功凭据时就打印「待核实」。这里练习读账，程序不会真的发起扣款。',
    input:'想查的操作编号',
    cases:[
      ['17 号',17,'查到回执 08，拿回这张单据就能继续。无需重复执行。'],
      ['18 号',18,'查不到凭据，暂时无法确定有没有执行成功。需向执行方核实，不能立即换号再试。'],
    ],
    run:n=>({
      code:'book = {17: "回执 08"}\nnumber = '+n+'\nprint(book.get(number, "待核实"))',
      output:({17:'回执 08'})[n]||'待核实',
    }),
  },
  tower:{
    title:'恢复后，哪些批次还要做？',
    tip:'done 只记录完整提交过的最后一批。range 从给定的起点数到终点之前，所以要跑到第 8 批，终点要写 9。list 把这些批号列出来。',
    input:'最后一份可信存档',
    cases:[
      ['v4',4,'第 4 批已包含在参数中，从第 5 批继续。新产生的记录从第 65 趟开始。'],
      ['v6',6,'前 6 批都已学过，剩下第 7、8 批。新产生的记录从第 97 趟开始。'],
      ['v8',8,'空列表 [] 表示训练已经完成，不需要补发。还要核对评估结果。'],
    ],
    run:n=>({
      code:'done = '+n+'\nleft = range(done + 1, 9)\nprint(list(left))',
      output:'['+Array.from({length:8-n},(_,i)=>i+n+1).join(', ')+']',
    }),
  },
  peak:{
    title:'把计时换成每秒有效产出',
    tip:'固定同一组 128 条输入，且每条输出一致。median 从三次耗时里取中间值。1 秒有 1000 毫秒，试算两组的每秒条数。',
    input:'判分方案',
    cases:[
      ['逐条发送',[106,100,97],'中位耗时 100 毫秒，平均每秒处理 1280 条。'],
      ['合并发送',[80,115,76],'中位耗时 80 毫秒，每秒 1600 条，比原来多 25%。这是这段判分的教学计时，整套系统还要另测。'],
    ],
    run:times=>({
      code:'from statistics import median\ntimes = ['+times.join(', ')+']\nms = median(times)\nprint(128 * 1000 / ms)',
      output:(128000/[...times].sort((a,b)=>a-b)[1]).toFixed(1),
    }),
  },
};
