// Each line is an exact, indentation-trimmed excerpt from the pinned checkout.
export const revision='c147f560992eda47e4b599f20d536b63c51d23a4';
export const sourceURL=(file,line,end=line)=>
  'https://github.com/verl-project/verl/blob/'+revision+'/verl/'+file+'#L'+line+(end===line?'':'-L'+end);

const tools='experimental/agent_loop/tool_agent_loop.py';
export const trail=[
  {
    label:'启动',file:'trainer/main_ppo.py',fn:'run_ppo',target:106,
    question:'哪一行让远程任务开始跑训练，并等待它返回？',
    intro:'启动脚本把训练设置交给 main_ppo。Ray 负责分配工作。先找到用这些设置真正开始干活的那一行。',
    lines:[
      [87,'ray.init(**OmegaConf.to_container(ray_init_kwargs))','还没连上 Ray 时，先把分工所需的运行环境准备好。'],
      [105,'runner = task_runner_class.remote()','常规启动时创建一名远程负责人。现在它还没有收到 run 指令。'],
      [106,'ray.get(runner.run.remote(config))','里面的 run.remote 把设置交给远程负责人并发起运行，外层 ray.get 等它结束。'],
    ],
    link:['trainer/main_ppo.py',195,202,'跟进 run'],
    bridge:'负责人准备好读取题目的程序和训练器，再用 fit 进入训练循环。',
  },
  {
    label:'采样',file:'trainer/ppo/v1/streaming_dataloader.py',fn:'_submit_batch_to_rollout',target:504,
    question:'哪一行把一批题发去生成回答？',
    intro:'采样就是让模型试答。这批有 8 道题，每题试两次。只盯住其中的 17 + 51，把它的两次尝试记为 A 和 B。',
    lines:[
      [503,'self._register_prompts(batch, partition_id)','登记这批题目，让后面能按编号跟踪它们。'],
      [504,'self.agent_loop_manager.generate_sequences(batch)','把题目交给负责生成的管理器。它会让模型作答，期间也可能调用工具。'],
      [505,'return len(batch)','这里返回的是发出的题目数。每道题可能产生多次尝试。'],
    ],
    link:['trainer/ppo/v1/agent_loop_tq.py',162,183,'找循环里的 n'],
    bridge:'每道题按 n 启动多次尝试。这里 n 等于 2，同题的尝试有不同的 session_id。A、B 是教学别名。',
  },
  {
    label:'调用',file:tools,fn:'_call_tool',target:501,
    question:'哪一行真正调用了这次的加法函数？',
    intro:'设模型请求 add_pair(17, 51)。实验把这个函数注册成 FunctionTool。顺着这一分支读，遇到 await 就理解成等结果。',
    lines:[
      [494,'tool = active_tools[tool_name]','按名字查找已经注册的工具，接下来才会传入两个数。'],
      [496,'if isinstance(tool, FunctionTool):','判断这个工具是否属于函数式工具，据此决定走哪个分支。'],
      [501,'raw = await tool.call(tool_args)','用参数调用这个函数，等待结果。成功时这里接到的是工具返回的文字 68。'],
      [507,'tool_execution_response, tool_reward, res = await tool.execute(','这条是另一分支的开头。带有创建、执行和释放步骤的 BaseTool 走这里。'],
    ],
    link:[tools,331,341,'对照派发与回收'],
    bridge:'工具任务会被收集并一起等待。排查时记下请求号、轮次、工具序号和尝试号，才能核对每次返回。',
  },
  {
    label:'回信',file:tools,fn:'_handle_processing_tools_state',target:398,
    question:'哪一行把工具回信写进这次尝试的对话历史？',
    intro:'工具算出 68 后，模型还需要读到它。注意临时列表 add_messages 与对话历史 agent_data.messages 的区别。',
    lines:[
      [363,'message = {"role": "tool", "content": tool_response.text or ""}','把工具返回的文本装成一条消息，标明它由工具提供。'],
      [367,'add_messages.append(message)','把消息放进本轮的临时列表。它还没写入对话历史。'],
      [398,'agent_data.messages.extend(add_messages)','把本轮收集的消息一起追加到对话历史中。接下来还要把文本转成模型能读取的数字。'],
      [431,'return AgentState.GENERATING','长度等条件允许时，回到生成状态，让模型接着回答。'],
    ],
    link:[tools,398,417,'查看模型输入如何更新'],
    bridge:'这次 A、B 的工具都算出 68。模型读完后，A 写下 #### 68，B 却写下 #### 69。工具回信和最终答案要分别检查。',
  },
  {
    label:'更新',file:'trainer/ppo/v1/trainer_base.py',fn:'_step_once',target:725,
    question:'哪一行向训练端发起了策略模型的更新？',
    intro:'按最终数字评分，A 得 1 分，B 得 0 分。算法会比较同一道题的多次尝试。Actor 就是要学会更好地选择动作的模型。',
    lines:[
      [701,'batch = self._compute_old_log_prob(batch, metrics=metrics)','核算原来的模型对已选动作给了多大的概率。'],
      [715,'batch = self._compute_advantage(batch, metrics=metrics)','计算优势，即衡量一次尝试相对表现的学习信号。还要把信号交给训练端。'],
      [725,'batch = self._update_actor(batch, metrics=metrics)','满足更新条件时，把整理好的批次交给策略更新函数。还需查返回结果才能确认执行成功。'],
      [727,'return batch','把这一步处理过的批次交还上层。'],
    ],
    link:['trainer/ppo/v1/trainer_base.py',1907,1913,'跟进 update_actor'],
    bridge:'工作组执行更新，训练器汇总指标。确认更新确实完成后，还需要用新题评估模型的表现。',
  },
];

export function inspectTrace(lines,count){
  const broken=trail.findIndex((stop,i)=>lines[i]!==stop.target);
  if(broken>=0){
    const stop=trail[broken];
    const line=stop.lines.find(row=>row[0]===lines[broken]);
    return {ok:false,broken,message:line?'第 '+line[0]+' 行 · '+line[2]:'先给「'+stop.label+'」选一行代码。'};
  }
  const value=String(count).trim();
  if(!/^\d+$/.test(value)||Number(value)!==16){
    const tip=value==='8'?'8 是题目数。':value==='96'?'96 是六步合计的尝试数。':'这里只算第一批。';
    return {ok:false,broken:trail.length,message:tip+'每道题要试两次，想想 8 组各 2 条共有多少条。'};
  }
  return {ok:true,broken:null,message:'8 道题 × 每题 2 次 = 16 条尝试。每次约定调用一次工具，下一步去查有没有回信重复或丢失。'};
}
